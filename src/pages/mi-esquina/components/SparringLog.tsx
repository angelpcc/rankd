import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { fmtDecimal } from '@/lib/formatNumber';
import { addDays, isoOf } from '@/lib/week';
import { BlockHead, Empty, Field, Item, Stepper } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import { useOwnRows } from '../lib/useOwnRows';
import DayChips from './DayChips';
import RecordSheet, { RowsGate } from './RecordSheet';
import SparringPlayer from './SparringPlayer';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Abre directamente la hoja para apuntar uno. */
  startNew?: boolean;
}

interface Sparring {
  id: string;
  session_date: string;
  rounds: number;
  round_minutes: number;
  partner: string | null;
  partner_level: string | null;
  intensity: number;
  what_worked: string | null;
  what_didnt: string | null;
  notes: string | null;
  video_path: string | null;
  video_url: string | null;
  video_kind: string | null;
}

// Tope de subida: 500 MB (igual que el bucket). Para sesiones largas, mejor un enlace.
const MAX_UPLOAD_MB = 500;
const PAGE = 20;
const LEVELS = [['similar', 'mc_sp_level_similar'], ['mas_fuerte', 'mc_sp_level_stronger'], ['mas_flojo', 'mc_sp_level_weaker']] as const;
const hasVideo = (x: Partial<Sparring>) => !!(x.video_path || x.video_url);
const dropVideo = (path: string) => supabase.storage.from('sparring-videos').remove([path]);

/**
 * Sparring: lo que más se parece a pelear. Se apunta en medio minuto (asaltos
 * y qué funcionó) y lo que no funcionó vuelve a salir arriba para repasarlo.
 */
export default function SparringLog({ profile, showToast, startNew }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const { items, state, retry, save, remove } = useOwnRows<Sparring>('sparring_sessions', profile.id, 'session_date');
  const [form, setForm] = useState<Partial<Sparring> | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<Sparring | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [saving, setSaving] = useState(false);

  const fresh = (): Partial<Sparring> => ({ session_date: isoOf(new Date()), rounds: items[0]?.rounds ?? 5, round_minutes: Number(items[0]?.round_minutes) || 3, intensity: 3 });
  const started = useRef(false);
  useEffect(() => {
    if (!startNew || started.current || state !== 'ready') return;
    started.current = true;
    setForm(fresh());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startNew, state]);

  if (state !== 'ready') return <RowsGate state={state} icon="ri-boxing-line" onRetry={retry} />;
  if (playing) return <SparringPlayer profile={profile} sparring={playing} showToast={showToast} onBack={() => setPlaying(null)} />;

  const day = (iso: string, long?: boolean) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, long ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' });
  const rounds = (x: Sparring) => `${x.rounds} × ${fmtDecimal(Number(x.round_minutes))} min`;
  const open = (x: Partial<Sparring>) => { setOpenId(null); setFile(null); setLink(''); setForm(x); };
  const put = (patch: Partial<Sparring>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async () => {
    if (!form || saving) return;
    if (!form.rounds) { showToast(t('ap_rg_need_rounds'), 'error'); return; }
    setSaving(true);
    const before = items.find((x) => x.id === form.id);
    const video = { video_path: form.video_path ?? null, video_url: form.video_url ?? null, video_kind: form.video_kind ?? null };
    let uploaded: string | null = null;
    if (file) {
      const path = `${profile.id}/${Date.now()}.${(file.name.split('.').pop() || 'mp4').toLowerCase()}`;
      const { error } = await supabase.storage.from('sparring-videos').upload(path, file, { contentType: file.type || 'video/mp4' });
      // Si el vídeo no sube, el sparring se guarda igual: no se pierde lo escrito.
      if (error) showToast(t('mc_sv_upload_fail'), 'error');
      else { uploaded = path; Object.assign(video, { video_path: path, video_url: null, video_kind: 'upload' }); }
    } else if (link.trim()) Object.assign(video, { video_path: null, video_url: link.trim(), video_kind: 'external' });

    const txt = (v?: string | null) => v?.trim() || null;
    const { row, dropped } = await save({
      session_date: form.session_date, rounds: Math.round(form.rounds), round_minutes: form.round_minutes || 3, intensity: form.intensity ?? 3,
      partner: txt(form.partner), partner_level: form.partner_level ?? null, what_worked: txt(form.what_worked), what_didnt: txt(form.what_didnt), notes: txt(form.notes), ...video,
    }, ['session_date', 'rounds', 'round_minutes'], form.id);
    setSaving(false);
    const videoLost = dropped.some((c) => c.startsWith('video_'));
    if (uploaded && (!row || videoLost)) await dropVideo(uploaded);
    if (!row) { showToast(t('error_save'), 'error'); return; }
    if (before?.video_path && before.video_path !== row.video_path && !videoLost) await dropVideo(before.video_path);
    setForm(null);
    if (videoLost && (file || link.trim())) showToast(t('mc_sv_video_soon'), 'error');
    else if (!file || uploaded) showToast(t('mc_sp_saved'));
  };

  const del = async (x: Sparring) => {
    if (!window.confirm(t('ap_rg_confirm_delete'))) return;
    setOpenId(null);
    if (!(await remove(x.id))) { showToast(t('error_save'), 'error'); return; }
    // Las notas se van solas; el archivo del vídeo hay que quitarlo a mano.
    if (x.video_path) await dropVideo(x.video_path);
  };

  const since = isoOf(addDays(new Date(), -30));
  const recent = items.filter((x) => x.session_date >= since);
  const toReview = items.filter((x) => x.what_didnt?.trim()).slice(0, 3);
  const opened = items.find((x) => x.id === openId);

  return (
    <>
      <button type="button" className="rk-cta w-full" onClick={() => open(fresh())}>{t('mc_sp_new')}</button>

      {items.length === 0 ? <div className="mt-4"><Empty icon="ri-boxing-line" title={t('mc_sp_empty')} text={t('mc_sp_subtitle')} /></div> : (
        <>
          <div className="ap-figs mt-4">
            <p className="ap-fig"><strong>{recent.reduce((a, x) => a + (x.rounds || 0), 0)}</strong><span>{t('ap_rg_rounds_30')}</span></p>
            <p className="ap-fig"><strong>{recent.length}</strong><span>{t('ap_rg_sessions_30')}</span></p>
          </div>

          {toReview.length > 0 && (
            <>
              <BlockHead title={t('mc_sp_review_title')} />
              <div className="ap-list">{toReview.map((x) => <Item key={x.id} icon="ri-focus-2-line" label={x.what_didnt} hint={day(x.session_date)} onClick={() => setOpenId(x.id)} />)}</div>
            </>
          )}

          <BlockHead title={t('ap_rg_history')} />
          <div className="ap-list">
            {items.slice(0, limit).map((x) => (
              <Item key={x.id} icon={hasVideo(x) ? 'ri-movie-line' : 'ri-boxing-line'} label={rounds(x)} value={day(x.session_date)} onClick={() => setOpenId(x.id)}
                hint={[x.partner && `${t('mc_sp_with')} ${x.partner}`, t('ap_rg_intensity_n', { n: x.intensity })].filter(Boolean).join(' · ')} />
            ))}
          </div>
          {items.length > limit && <button type="button" className="rk-nav-btn w-full mt-4" onClick={() => setLimit((n) => n + PAGE)}>{t('ap_more_items')}</button>}
        </>
      )}

      {opened && (
        <RecordSheet title={rounds(opened)} onClose={() => setOpenId(null)} onEdit={() => open(opened)} onDelete={() => del(opened)}
          sub={[day(opened.session_date, true), t('ap_rg_intensity_n', { n: opened.intensity })].join(' · ')}
          footer={hasVideo(opened) ? <button type="button" className="rk-cta w-full" onClick={() => { setOpenId(null); setPlaying(opened); }}>{t('mc_sv_watch')}</button> : undefined}
          lines={[
            { label: t('mc_sp_worked'), text: opened.what_worked }, { label: t('mc_sp_didnt'), text: opened.what_didnt },
            { label: t('mc_sp_partner'), text: opened.partner && [opened.partner, LEVELS.find(([v]) => v === opened.partner_level)?.[1]].filter(Boolean).map((v, i) => (i ? t(v as string).toLowerCase() : v)).join(', ') },
            { label: t('mc_sp_notes'), text: opened.notes },
          ]} />
      )}

      {form && (
        <BottomSheet open onClose={() => setForm(null)} title={t(form.id ? 'ap_rg_edit_sparring' : 'mc_sp_new')}
          footer={<button type="button" className="rk-cta w-full" disabled={saving} onClick={submit}>{saving ? t(file ? 'ap_rg_uploading' : 'mc_saving') : t('mc_save')}</button>}>
          <div className="space-y-5">
            <DayChips value={form.session_date || isoOf(new Date())} onChange={(d) => put({ session_date: d })} />
            <div className="space-y-2">
              <Stepper label={t('mc_sp_rounds')} value={form.rounds ?? 0} max={30} onChange={(v) => put({ rounds: v })} />
              <Stepper label={t('mc_sp_round_min')} unit="min" value={Number(form.round_minutes) || 0} step={0.5} max={15} onChange={(v) => put({ round_minutes: v })} />
            </div>
            <div>
              <p className="ap-legend">{t('ap_rg_intensity')}</p>
              <div className="ap-chips ap-chips--fit">{[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" aria-pressed={form.intensity === v} onClick={() => put({ intensity: v })}>{v}</button>)}</div>
            </div>
            <Field label={t('mc_sp_worked')}><textarea className="ap-input" rows={2} value={form.what_worked ?? ''} maxLength={400} placeholder={t('mc_sp_worked_ph')} onChange={(e) => put({ what_worked: e.target.value })} /></Field>
            <Field label={t('mc_sp_didnt')}><textarea className="ap-input" rows={2} value={form.what_didnt ?? ''} maxLength={400} placeholder={t('mc_sp_didnt_ph')} onChange={(e) => put({ what_didnt: e.target.value })} /></Field>

            <details className="ap-fold" open={!!(form.id && (form.partner || form.notes || hasVideo(form)))}>
              <summary>{t('ap_rg_more')}</summary>
              <div className="space-y-5 pt-2">
                <Field label={t('mc_sp_partner')}><input className="ap-input" value={form.partner ?? ''} maxLength={60} placeholder={t('mc_sp_partner_ph')} onChange={(e) => put({ partner: e.target.value })} /></Field>
                <div>
                  <p className="ap-legend">{t('mc_sp_partner_level')}</p>
                  <div className="ap-chips">{LEVELS.map(([v, k]) => <button key={v} type="button" aria-pressed={form.partner_level === v} onClick={() => put({ partner_level: form.partner_level === v ? null : v })}>{t(k)}</button>)}</div>
                </div>
                <div>
                  <p className="ap-legend">{t('mc_sv_video')}</p>
                  {file || hasVideo(form) ? (
                    <div className="rg-file">
                      <i aria-hidden className="ri-movie-line" />
                      <span>{file ? `${file.name} · ${Math.max(1, Math.round(file.size / 1048576))} MB` : form.video_url || t('ap_rg_has_video')}</span>
                      <button type="button" className="ap-icon" aria-label={t('ap_rg_remove_video')} onClick={() => { setFile(null); put({ video_path: null, video_url: null, video_kind: null }); }}><i aria-hidden className="ri-close-line" /></button>
                    </div>
                  ) : (
                    <>
                      <label className="rk-nav-btn w-full cursor-pointer">
                        <i aria-hidden className="ri-upload-2-line" />{t('mc_sv_pick_file')}
                        <input type="file" accept="video/*" className="sr-only" onChange={(e) => {
                          const f = e.target.files?.[0] ?? null;
                          if (f && f.size > MAX_UPLOAD_MB * 1048576) { showToast(t('mc_sv_too_big', { mb: MAX_UPLOAD_MB }), 'error'); return; }
                          setFile(f); setLink('');
                        }} />
                      </label>
                      <input className="ap-input mt-2" type="url" inputMode="url" value={link} placeholder={t('mc_sv_link_ph')} aria-label={t('mc_sv_link_ph')} onChange={(e) => setLink(e.target.value)} />
                      <p className="ap-sub mt-2">{t('ap_rg_video_hint', { mb: MAX_UPLOAD_MB })}</p>
                    </>
                  )}
                </div>
                <Field label={t('mc_sp_notes')}><textarea className="ap-input" rows={2} value={form.notes ?? ''} maxLength={400} onChange={(e) => put({ notes: e.target.value })} /></Field>
              </div>
            </details>
          </div>
        </BottomSheet>
      )}
    </>
  );
}
