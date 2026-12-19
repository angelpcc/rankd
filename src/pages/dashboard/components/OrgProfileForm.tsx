import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile, type Organization } from '@/lib/supabase';
import { Field } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import AvatarUpload from './AvatarUpload';

/** Campos de marca (migración 0007). Si aún no está aplicada, llegan vacíos. */
export type OrgRow = Organization & { industry?: string | null; sponsorship_budget?: string | null; target_disciplines?: string[] | null };

// Se guardan tal cual en la base: no traducir el valor.
const INDUSTRIES = [
  'Equipamiento deportivo', 'Nutrición / Suplementos', 'Ropa deportiva',
  'Tecnología', 'Bebidas', 'Seguros', 'Finanzas', 'Medios / Streaming', 'Otro',
];
const BUDGETS = ['< 1.000€', '1.000€ – 5.000€', '5.000€ – 20.000€', '20.000€ – 50.000€', '> 50.000€'];
const DISCIPLINES = ['Boxeo', 'MMA', 'Kickboxing', 'Muay Thai', 'Wrestling', 'BJJ'];

interface Props {
  profile: Profile;
  org: OrgRow | null;
  onAvatar: (url: string) => void;
  onSaved: (p: Profile, o: OrgRow | null) => void;
}

/** Datos de una promotora, gimnasio, mánager, marca o entrenador. */
export default function OrgProfileForm({ profile, org, onAvatar, onSaved }: Props) {
  const { t } = useTranslation();
  const isBrand = profile.user_type === 'brand';
  // El entrenador no tiene ficha de organización: solo sus datos personales.
  const isCoach = profile.user_type === 'coach';
  const [saving, setSaving] = useState(false);
  const [p, setP] = useState({
    full_name: profile.full_name || '', bio: profile.bio || '', location: profile.location || '',
    website: profile.website || '', instagram: profile.instagram || '', twitter: profile.twitter || '',
  });
  const [o, setO] = useState({
    org_name: org?.org_name || '', description: org?.description || '', founded_year: org?.founded_year?.toString() || '',
    events_organized: String(org?.events_organized ?? 0), fighters_managed: String(org?.fighters_managed ?? 0),
    industry: org?.industry || '', sponsorship_budget: org?.sponsorship_budget || '',
  });
  const [disciplines, setDisciplines] = useState<string[]>(org?.target_disciplines || []);

  const save = async () => {
    setSaving(true);
    const now = new Date().toISOString();
    const profileRow = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v.trim()])) as typeof p;
    const { error: e1 } = await supabase.from('profiles').update({ ...profileRow, updated_at: now }).eq('id', profile.id);
    let error = e1;
    let saved: OrgRow | null = org;
    if (!error && !isCoach) {
      const base: Record<string, unknown> = {
        profile_id: profile.id, org_name: o.org_name.trim() || profileRow.full_name, org_type: profile.user_type,
        description: o.description.trim() || null, founded_year: o.founded_year ? parseInt(o.founded_year, 10) : null,
        fighters_managed: parseInt(o.fighters_managed, 10) || 0, updated_at: now,
        ...(isBrand ? {} : { events_organized: parseInt(o.events_organized, 10) || 0 }),
      };
      const extra = isBrand ? { industry: o.industry || null, sponsorship_budget: o.sponsorship_budget || null, target_disciplines: disciplines } : {};
      const write = (row: Record<string, unknown>) => (org
        ? supabase.from('organizations').update(row).eq('id', org.id).select().maybeSingle()
        : supabase.from('organizations').insert(row).select().maybeSingle());
      let res = await write({ ...base, ...extra });
      // Sin la migración 0007 no existen los campos de marca: se guarda el resto.
      if (isBrand && res.error && /column|schema cache/i.test(res.error.message || '')) res = await write(base);
      error = res.error;
      saved = (res.data as OrgRow | null) ?? org;
    }
    setSaving(false);
    if (error) { showToast(t('dash_org_save_error'), 'error'); return; }
    showToast(t('dash_org_saved_ok'));
    onSaved({ ...profile, ...profileRow }, saved);
  };

  const text = (k: keyof typeof p, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label}><input className="ap-input" value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value })} {...props} /></Field>
  );
  const num = (k: 'founded_year' | 'events_organized' | 'fighters_managed', label: string, max = 4) => (
    <Field label={label}>
      <input className="ap-input" inputMode="numeric" maxLength={max} value={o[k]} onChange={(e) => setO({ ...o, [k]: e.target.value.replace(/\D/g, '') })} />
    </Field>
  );
  const countLabel = t({ manager: 'dash_org_fighters_label', gym: 'dash_org_athletes_label', brand: 'dash_brand_active_sponsorships' }[profile.user_type as string] || 'dash_org_collab_label');

  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <AvatarUpload userId={profile.id} currentAvatarUrl={profile.avatar_url} displayName={o.org_name || p.full_name || 'R'}
        onUploadSuccess={(url) => { onAvatar(url); showToast(t('ap_photo_saved')); }}
        onError={(msg) => showToast(msg, 'error')} />

      {isCoach ? (
        <>
          {text('full_name', t('dash_full_name'), { autoComplete: 'name' })}
          <Field label={t('dash_bio')}><textarea className="ap-input" rows={3} value={p.bio} onChange={(e) => setP({ ...p, bio: e.target.value })} /></Field>
          {text('location', t('dash_location'))}
        </>
      ) : (
        <>
          <Field label={t(isBrand ? 'ap_brand_name' : 'dash_org_name_label')}>
            <input className="ap-input" value={o.org_name} onChange={(e) => setO({ ...o, org_name: e.target.value })} />
          </Field>
          <Field label={t('dash_org_desc_label')}>
            <textarea className="ap-input" rows={4} value={o.description} onChange={(e) => setO({ ...o, description: e.target.value })} />
          </Field>
          {text('location', t('dash_org_location_label'))}
          {isBrand && (
            <Field label={t('dash_brand_sector_label')}>
              <select className="ap-input" value={o.industry} onChange={(e) => setO({ ...o, industry: e.target.value })}>
                <option value="">{t('ap_choose')}</option>
                {INDUSTRIES.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </Field>
          )}
        </>
      )}

      <details className="ap-fold">
        <summary>{t('ap_more_data')}</summary>
        <div className="space-y-6 pt-4">
          {!isCoach && text('full_name', t('dash_org_contact_label'), { autoComplete: 'name' })}
          {!isCoach && !isBrand && (
            <Field label={t('dash_org_bio_label')}><textarea className="ap-input" rows={3} value={p.bio} onChange={(e) => setP({ ...p, bio: e.target.value })} /></Field>
          )}
          {isBrand && (
            <>
              <div>
                <p className="ap-legend">{t('dash_brand_disciplines_label')}</p>
                <div className="ap-chips">
                  {DISCIPLINES.map((d) => (
                    <button key={d} type="button" aria-pressed={disciplines.includes(d)}
                      onClick={() => setDisciplines((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d]))}>{d}</button>
                  ))}
                </div>
              </div>
              <Field label={t('dash_brand_budget_label')}>
                <select className="ap-input" value={o.sponsorship_budget} onChange={(e) => setO({ ...o, sponsorship_budget: e.target.value })}>
                  <option value="">{t('ap_choose')}</option>
                  {BUDGETS.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </Field>
            </>
          )}
          {!isCoach && (
            <div className="grid grid-cols-2 gap-3">
              {num('founded_year', t('dash_org_founded_label'))}
              {!isBrand && num('events_organized', t('dash_org_events_label'))}
              {num('fighters_managed', countLabel, 5)}
            </div>
          )}
          {text('website', t('dash_org_website_label'), { type: 'url', inputMode: 'url', placeholder: 'https://', autoCapitalize: 'none' })}
          {text('instagram', 'Instagram', { placeholder: t('ap_handle'), autoCapitalize: 'none' })}
          {text('twitter', 'X', { placeholder: t('ap_handle'), autoCapitalize: 'none' })}
        </div>
      </details>

      <div className="ap-save">
        <button type="submit" className="rk-cta w-full" disabled={saving}>{saving ? t('dash_saving') : t('mc_save')}</button>
      </div>
    </form>
  );
}
