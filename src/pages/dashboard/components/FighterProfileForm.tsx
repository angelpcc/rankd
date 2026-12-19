import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile, type Fighter } from '@/lib/supabase';
import { Field, SwitchRow } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import AvatarUpload from './AvatarUpload';

const DISCIPLINES = ['boxing', 'mma', 'kickboxing', 'muay_thai', 'wrestling', 'bjj', 'other'];
const WEIGHTS = [
  'Minimosca', 'Mosca', 'Gallo', 'Pluma', 'Ligero', 'Superligero',
  'Welter', 'Superwelter', 'Medio', 'Supermedio', 'Semipesado', 'Crucero', 'Pesado',
];
const LEVELS = ['amateur', 'semi_pro', 'professional'];
// Se guardan tal cual en la base: no traducir el valor.
const LOOKING = ['Combates', 'Contrato profesional', 'Patrocinio', 'Manager', 'Promotora', 'Entrenamiento'];
const COUNTRIES = [
  'Argentina', 'Bolivia', 'Brasil', 'Chile', 'Colombia', 'Costa Rica', 'Cuba',
  'Ecuador', 'El Salvador', 'España', 'Estados Unidos', 'Francia', 'Alemania',
  'Guatemala', 'Honduras', 'Italia', 'México', 'Nicaragua', 'Panamá', 'Paraguay',
  'Perú', 'Portugal', 'Puerto Rico', 'Reino Unido', 'República Dominicana',
  'Uruguay', 'Venezuela', 'Marruecos', 'Argelia', 'Senegal', 'Nigeria',
  'Japón', 'Corea del Sur', 'Tailandia', 'Australia', 'Otro',
];

interface Props {
  profile: Profile;
  fighter: Fighter | null;
  isHobby: boolean;
  onAvatar: (url: string) => void;
  onSaved: (p: Profile, f: Fighter | null) => void;
}

/** Editar el perfil: lo básico a la vista y el resto en "Más datos". */
export default function FighterProfileForm({ profile, fighter, isHobby, onAvatar, onSaved }: Props) {
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);
  const [p, setP] = useState({
    full_name: profile.full_name || '', bio: profile.bio || '', location: profile.location || '',
    instagram: profile.instagram || '', tiktok: profile.tiktok || '', youtube: profile.youtube || '', twitter: profile.twitter || '',
  });
  const [f, setF] = useState({
    nickname: fighter?.nickname || '', discipline: fighter?.discipline || '', weight_class: fighter?.weight_class || '',
    age: fighter?.age?.toString() || '', nationality: fighter?.nationality || '',
    wins: String(fighter?.wins ?? 0), losses: String(fighter?.losses ?? 0), draws: String(fighter?.draws ?? 0), kos: String(fighter?.kos ?? 0),
    experience_level: fighter?.experience_level || 'amateur', gym: fighter?.gym || '', coach: fighter?.coach || '',
    looking_for: fighter?.looking_for || [], highlight_video: fighter?.highlight_video || '', is_available: fighter?.is_available ?? true,
  });

  const save = async () => {
    setSaving(true);
    const now = new Date().toISOString();
    const profileRow = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v.trim()])) as typeof p;
    const n = (v: string) => parseInt(v, 10) || 0;
    const fighterRow = {
      profile_id: profile.id, nickname: f.nickname.trim(), discipline: f.discipline || null, weight_class: f.weight_class || null,
      age: f.age ? n(f.age) : null, nationality: f.nationality.trim(),
      wins: n(f.wins), losses: n(f.losses), draws: n(f.draws), kos: n(f.kos),
      experience_level: f.experience_level || null, gym: f.gym.trim(), coach: f.coach.trim(),
      looking_for: f.looking_for, highlight_video: f.highlight_video.trim(), is_available: f.is_available, updated_at: now,
    };
    const { error } = await supabase.from('profiles').update({ ...profileRow, updated_at: now }).eq('id', profile.id);
    const res = error ? null : fighter
      ? await supabase.from('fighters').update(fighterRow).eq('id', fighter.id).select().maybeSingle()
      : await supabase.from('fighters').insert(fighterRow).select().maybeSingle();
    setSaving(false);
    if (error || res?.error) { showToast(t('dash_save_error'), 'error'); return; }
    showToast(t('dash_saved_ok'));
    onSaved({ ...profile, ...profileRow }, (res?.data as Fighter | null) ?? fighter);
  };

  const text = (k: keyof typeof p, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label}><input className="ap-input" value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value })} {...props} /></Field>
  );
  const ftext = (k: 'nickname' | 'age' | 'gym' | 'coach' | 'highlight_video', label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label}><input className="ap-input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} /></Field>
  );
  const chips = (label: string, options: { v: string; l: string }[], on: (v: string) => boolean, pick: (v: string) => void) => (
    <div>
      <p className="ap-legend">{label}</p>
      <div className="ap-chips">
        {options.map((o) => <button key={o.v} type="button" aria-pressed={on(o.v)} onClick={() => pick(o.v)}>{o.l}</button>)}
      </div>
    </div>
  );

  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <AvatarUpload userId={profile.id} currentAvatarUrl={profile.avatar_url} displayName={p.full_name || 'R'}
        onUploadSuccess={(url) => { onAvatar(url); showToast(t('ap_photo_saved')); }}
        onError={(msg) => showToast(msg, 'error')} />

      {text('full_name', t('dash_full_name'), { autoComplete: 'name' })}
      {chips(t('dash_discipline'), DISCIPLINES.map((v) => ({ v, l: t(`disc_${v}`) })), (v) => f.discipline === v, (v) => setF({ ...f, discipline: v }))}

      {!isHobby && (
        <>
          <Field label={t('dash_weight_class')}>
            <select className="ap-input" value={f.weight_class} onChange={(e) => setF({ ...f, weight_class: e.target.value })}>
              <option value="">{t('ap_choose')}</option>
              {WEIGHTS.map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
          </Field>
          {chips(t('dash_exp_level'), LEVELS.map((v) => ({ v, l: t(`exp_${v}`) })), (v) => f.experience_level === v, (v) => setF({ ...f, experience_level: v }))}
          <div>
            <p className="ap-legend">{t('ap_record')}</p>
            <div className="grid grid-cols-4 gap-2">
              {([['wins', 'dash_fighter_wins'], ['losses', 'dash_fighter_losses'], ['draws', 'dash_fighter_draws'], ['kos', 'dash_fighter_kos']] as const).map(([k, label]) => (
                <label key={k} className="text-center">
                  <input className="ap-input ap-input--num text-center" style={{ padding: '10px 4px' }} inputMode="numeric" value={f[k]}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
                  <span className="ap-sub block">{t(label)}</span>
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      <details className="ap-fold">
        <summary>{t('ap_more_data')}</summary>
        <div className="space-y-6 pt-4">
          {ftext('nickname', t('dash_nickname'))}
          <Field label={t('dash_bio')}>
            <textarea className="ap-input" rows={3} value={p.bio} onChange={(e) => setP({ ...p, bio: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            {ftext('age', t('dash_age'), { inputMode: 'numeric', maxLength: 2 })}
            <Field label={t('dash_nationality')}>
              <select className="ap-input" value={f.nationality} onChange={(e) => setF({ ...f, nationality: e.target.value })}>
                <option value="">{t('ap_choose')}</option>
                {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
          </div>
          {text('location', t('dash_location'))}
          {ftext('gym', t('dash_gym'))}
          {ftext('coach', t('dash_coach'))}
          {!isHobby && (
            <>
              {chips(t('dash_looking_for'), LOOKING.map((v) => ({ v, l: v })), (v) => f.looking_for.includes(v),
                (v) => setF({ ...f, looking_for: f.looking_for.includes(v) ? f.looking_for.filter((x) => x !== v) : [...f.looking_for, v] }))}
              <div className="ap-list">
                <SwitchRow label={t('dash_available_toggle')} hint={t('dash_available_desc')} on={f.is_available} onChange={(v) => setF({ ...f, is_available: v })} />
              </div>
              {ftext('highlight_video', t('dash_highlight_video'), { type: 'url', inputMode: 'url' })}
            </>
          )}
          {text('instagram', 'Instagram', { placeholder: t('ap_handle'), autoCapitalize: 'none' })}
          {text('tiktok', 'TikTok', { placeholder: t('ap_handle'), autoCapitalize: 'none' })}
          {text('youtube', 'YouTube', { placeholder: 'https://youtube.com/…', inputMode: 'url', autoCapitalize: 'none' })}
          {text('twitter', 'X', { placeholder: t('ap_handle'), autoCapitalize: 'none' })}
        </div>
      </details>

      <div className="ap-save">
        <button type="submit" className="rk-cta w-full" disabled={saving}>{saving ? t('dash_saving') : t('mc_save')}</button>
      </div>
    </form>
  );
}
