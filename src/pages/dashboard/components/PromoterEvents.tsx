import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type OrgEvent, type Profile } from '@/lib/supabase';
import { isPastEvent } from '@/lib/opportunityDate';
import { useImageUpload } from '@/hooks/useImageUpload';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from '@/components/app/AppShell';
import PhotoField from '@/components/app/PhotoField';
import { BlockHead, Empty, Facts, Field, Item, ScreenHead, SwitchRow } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import BoutManager from './BoutManager';

/**
 * Eventos de la promotora. Una lista; al tocar uno se ve y se cambia. La
 * cartelera de combates es otra pantalla y va en la dirección (?cartelera=).
 */
export default function PromoterEvents({ profile, onChanged }: { profile: Profile; onChanged?: () => void }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [events, setEvents] = useState<OrgEvent[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<OrgEvent | null>(null);
  const [form, setForm] = useState<Partial<OrgEvent> | null>(params.has('nuevo') ? { status: 'published' } : null);
  const { deleteImage } = useImageUpload({ bucket: 'event-posters', folder: profile.id });
  const closeForm = () => { setForm(null); if (params.has('nuevo')) setParams({ tab: 'events' }, { replace: true }); };

  const load = useCallback(async () => {
    setFailed(false);
    const { data, error } = await supabase.from('organization_events').select('*').eq('org_profile_id', profile.id).order('event_date', { ascending: true });
    if (error) { setFailed(true); return; }
    setEvents(data || []);
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const card = events?.find((e) => e.id === params.get('cartelera'));
  if (card) return <BoutManager profile={profile} event={card} onBack={() => setParams({ tab: 'events' })} />;

  const day = (e: OrgEvent) => e.event_date && new Date(`${e.event_date}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const draft = (e: OrgEvent) => e.status === 'draft';

  const toggle = async (e: OrgEvent) => {
    const status = draft(e) ? 'published' : 'draft';
    const { error } = await supabase.from('organization_events').update({ status, updated_at: new Date().toISOString() }).eq('id', e.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setEvents((l) => l && l.map((x) => (x.id === e.id ? { ...x, status } : x)));
    setOpen(null);
    showToast(t(status === 'published' ? 'ap_ev_published' : 'ap_ev_hidden'));
  };
  const remove = async (e: OrgEvent) => {
    if (!window.confirm(t('ap_delete_ask', { what: e.title }))) return;
    const { error } = await supabase.from('organization_events').delete().eq('id', e.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    if (e.image_url) await deleteImage(e.image_url);
    setEvents((l) => l && l.filter((x) => x.id !== e.id));
    setOpen(null);
    onChanged?.();
  };

  const row = (e: OrgEvent) => (
    <Item key={e.id} lead={e.image_url ? <img className="ap-thumb" src={e.image_url} alt="" loading="lazy" /> : undefined} icon="ri-calendar-event-line"
      label={e.title} hint={[day(e), e.location].filter(Boolean).join(' · ')} value={draft(e) ? t('evb_status_draft') : undefined} onClick={() => setOpen(e)} />
  );
  const past = (events || []).filter((e) => isPastEvent(e.event_date)).reverse();
  const next = (events || []).filter((e) => !isPastEvent(e.event_date));

  return (
    <>
      <ScreenHead title={t('ap_nav_events')} />
      {failed ? <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} /> : !events ? <ShellLoading /> : (
        <>
          <button type="button" className="rk-cta w-full mb-4" onClick={() => setForm({ status: 'published' })}>{t('pev_create')}</button>
          {next.length === 0 ? <Empty icon="ri-calendar-event-line" title={t(past.length ? 'dash_org_all_past_title' : 'dash_org_no_events_title')} text={t('ap_events_empty')} /> : <div className="ap-list">{next.map(row)}</div>}
          {past.length > 0 && <><BlockHead title={t('evb_filter_past')} /><div className="ap-list">{past.map(row)}</div></>}
        </>
      )}

      {open && (
        <BottomSheet open onClose={() => setOpen(null)} title={open.title}
          footer={(
            <div className="grid grid-cols-3 gap-2">
              <button type="button" className="rk-nav-btn" onClick={() => { setForm(open); setOpen(null); }}>{t('ap_pl_edit')}</button>
              <button type="button" className="rk-nav-btn" onClick={() => toggle(open)}>{t(draft(open) ? 'ap_publish' : 'ap_ev_hide')}</button>
              <button type="button" className="rk-nav-btn" onClick={() => remove(open)}>{t('ap_delete')}</button>
            </div>
          )}>
          <div className="space-y-4">
            {draft(open) && <p className="ap-note ap-note--raised"><i aria-hidden className="ri-eye-off-line" />{t('ap_ev_draft_note')}</p>}
            <Facts items={[[t('ap_of_when'), day(open)], [t('ap_of_where'), open.location], [t('ap_ev_tickets'), open.external_link && t('ap_ev_tickets_on')]]} />
            <div className="ap-list ap-list--raised">
              <Item icon="ri-boxing-line" label={t('evb_card')} hint={t('ap_ev_card_hint')} onClick={() => setParams({ tab: 'events', cartelera: open.id })} />
              {!draft(open) && <Item icon="ri-external-link-line" label={t('ap_ev_see')} onClick={() => navigate(`/evento/${open.id}`)} />}
            </div>
          </div>
        </BottomSheet>
      )}
      {form && <EventForm profile={profile} start={form} onClose={closeForm} onSaved={() => { closeForm(); void load(); onChanged?.(); }} />}
    </>
  );
}

function EventForm({ profile, start, onClose, onSaved }: { profile: Profile; start: Partial<OrgEvent>; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState(start);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const { uploadImage, deleteImage } = useImageUpload({ bucket: 'event-posters', folder: profile.id });
  const put = (v: Partial<OrgEvent>) => setF((x) => ({ ...x, ...v }));
  const link = f.external_link?.trim();

  const save = async () => {
    setBusy(true);
    const image_url = file ? await uploadImage(file) : f.image_url || null;
    if (file && !image_url) { setBusy(false); showToast(t('pev_poster_error'), 'error'); return; }
    const row = {
      user_id: profile.id, org_profile_id: profile.id, title: f.title!.trim(), description: f.description?.trim() || null, image_url, event_date: f.event_date || null,
      location: f.location?.trim() || null, external_link: link ? (/^https?:\/\//i.test(link) ? link : `https://${link}`) : null, status: f.status || 'published', updated_at: new Date().toISOString(),
    };
    const { error } = f.id ? await supabase.from('organization_events').update(row).eq('id', f.id) : await supabase.from('organization_events').insert(row);
    setBusy(false);
    if (error) { showToast(t('pev_save_error'), 'error'); return; }
    if (f.id && start.image_url && start.image_url !== image_url) void deleteImage(start.image_url);
    showToast(t(f.id ? 'pev_updated' : 'pev_created'));
    onSaved();
  };

  return (
    <BottomSheet open onClose={onClose} title={t(f.id ? 'pev_edit' : 'pev_new')}
      footer={<button type="button" className="rk-cta w-full" disabled={busy || !f.title?.trim()} onClick={save}>{t(busy ? 'mc_saving' : 'mc_save')}</button>}>
      <div className="space-y-5">
        <Field label={t('ap_of_title')}><input className="ap-input" value={f.title ?? ''} maxLength={120} placeholder={t('ap_ev_title_ph')} onChange={(e) => put({ title: e.target.value })} /></Field>
        <Field label={t('ap_of_when')}><input type="date" className="ap-input" value={f.event_date?.slice(0, 10) ?? ''} onChange={(e) => put({ event_date: e.target.value || null })} /></Field>
        <Field label={t('ap_of_where')}><input className="ap-input" value={f.location ?? ''} maxLength={120} placeholder={t('ap_ev_place_ph')} onChange={(e) => put({ location: e.target.value })} /></Field>
        <PhotoField label={t('ap_ev_poster')} url={f.image_url} file={file} onFile={setFile} onClear={() => { setFile(null); put({ image_url: null }); }} />
        <details className="ap-fold" open={!!f.id}>
          <summary>{t('ap_more_data')}</summary>
          <div className="space-y-5 pt-2">
            <Field label={t('ap_ev_tickets')} hint={t('ap_ev_tickets_hint')}><input type="url" inputMode="url" autoCapitalize="none" className="ap-input" value={f.external_link ?? ''} placeholder="https://" onChange={(e) => put({ external_link: e.target.value })} /></Field>
            <Field label={t('ap_of_desc')}><textarea className="ap-input" rows={3} maxLength={500} value={f.description ?? ''} onChange={(e) => put({ description: e.target.value })} /></Field>
          </div>
        </details>
        <div className="ap-list ap-list--raised">
          <SwitchRow label={t('ap_ev_visible')} hint={t(f.status === 'draft' ? 'ap_ev_draft_note' : 'ap_ev_visible_hint')} on={f.status !== 'draft'} onChange={(v) => put({ status: v ? 'published' : 'draft' })} />
        </div>
      </div>
    </BottomSheet>
  );
}
