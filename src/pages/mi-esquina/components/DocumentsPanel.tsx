import '../fuerza.css';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { Empty, Field, Item } from '@/components/app/ui';
import { useOwnRows } from '../lib/useOwnRows';
import RecordSheet, { RowsGate } from './RecordSheet';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

interface Doc {
  id: string;
  doc_type: string;
  title: string;
  issue_date: string | null;
  expiry_date: string | null;
  file_path: string | null;
  notes: string | null;
  created_at: string;
}

const BUCKET = 'fighter-docs';
const MAX_MB = 10;
/** Con cuánta antelación se avisa de que algo caduca. */
const WARN_DAYS = 30;

const TYPES = [
  { value: 'licencia', labelKey: 'mc_docs_type_license', icon: 'ri-shield-star-line' },
  { value: 'medico', labelKey: 'mc_docs_type_medical', icon: 'ri-heart-pulse-line' },
  { value: 'seguro', labelKey: 'mc_docs_type_insurance', icon: 'ri-file-shield-2-line' },
  { value: 'otro', labelKey: 'mc_docs_type_other', icon: 'ri-file-text-line' },
];
const typeOf = (v: string) => TYPES.find((x) => x.value === v) || TYPES[3];

function daysUntil(date: string): number {
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((new Date(`${date}T12:00:00`).getTime() - now.getTime()) / 86400000);
}
/** 0 caducado, 1 caduca pronto, 2 en vigor, 3 sin fecha: también es el orden de la lista. */
function rank(d: Pick<Doc, 'expiry_date'>): 0 | 1 | 2 | 3 {
  if (!d.expiry_date) return 3;
  const n = daysUntil(d.expiry_date);
  return n < 0 ? 0 : n <= WARN_DAYS ? 1 : 2;
}

/** Aviso para Hoy: solo sale si algo ha caducado o está a punto. */
export function DocumentExpiryAlert({ profile, onOpen }: { profile: Profile; onOpen: () => void }) {
  const { t } = useTranslation();
  const [n, setN] = useState({ expired: 0, warning: 0 });

  useEffect(() => {
    let alive = true;
    supabase.from('fighter_documents').select('expiry_date').eq('fighter_profile_id', profile.id).not('expiry_date', 'is', null)
      .then(({ data }) => {
        if (!alive || !data) return;
        const ranks = (data as { expiry_date: string }[]).map(rank);
        setN({ expired: ranks.filter((x) => x === 0).length, warning: ranks.filter((x) => x === 1).length });
      });
    return () => { alive = false; };
  }, [profile.id]);

  if (!n.expired && !n.warning) return null;
  return (
    <button type="button" onClick={onOpen} className="ap-note w-full text-left cursor-pointer">
      <i aria-hidden className="ri-folder-warning-line" style={n.expired ? { color: 'var(--red-ink)' } : undefined} />
      <span className="flex-1">{n.expired ? t('mc_docs_alert_expired', { count: n.expired }) : t('mc_docs_alert_warning', { count: n.warning })}</span>
      <b className="ap-more">{t('ap_review')}</b>
    </button>
  );
}

/**
 * Los papeles para competir: licencia, reconocimiento médico y seguro, con su
 * caducidad y el archivo a mano para cuando te lo pidan.
 */
export default function DocumentsPanel({ profile, showToast }: Props) {
  const { t, i18n } = useTranslation();
  const { items, state, retry, save, remove } = useOwnRows<Doc>('fighter_documents', profile.id, 'created_at');
  const [form, setForm] = useState<Partial<Doc> | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (state !== 'ready') return <RowsGate state={state} icon="ri-folder-shield-2-line" onRetry={retry} />;

  const nice = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  const stateOf = (d: Doc) => {
    const r = rank(d);
    if (r === 3) return t('mc_docs_st_none');
    if (r === 0) return t('mc_docs_st_expired', { date: nice(d.expiry_date!) });
    if (r === 2) return t('mc_docs_st_ok', { date: nice(d.expiry_date!) });
    const n = daysUntil(d.expiry_date!);
    return n === 0 ? t('mc_docs_st_today') : t('mc_docs_st_warning', { count: n });
  };
  const list = [...items].sort((a, b) => rank(a) - rank(b) || (a.expiry_date || '').localeCompare(b.expiry_date || ''));
  const opened = items.find((x) => x.id === openId);
  const put = (v: Partial<Doc>) => setForm((f) => ({ ...f, ...v }));
  const edit = (x: Partial<Doc>) => { setOpenId(null); setFile(null); setForm(x); };
  const dropFile = (path: string) => supabase.storage.from(BUCKET).remove([path]);

  const submit = async () => {
    if (!form || saving) return;
    setSaving(true);
    const before = items.find((x) => x.id === form.id);
    let path = form.file_path ?? null;
    if (file) {
      path = `${profile.id}/${Date.now()}.${(file.name.split('.').pop() || 'bin').toLowerCase()}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, file);
      if (error) { setSaving(false); showToast(t('mc_docs_upload_fail'), 'error'); return; }
    }
    const type = form.doc_type || 'licencia';
    const { row } = await save({
      doc_type: type, title: form.title?.trim() || t(typeOf(type).labelKey), issue_date: form.issue_date || null,
      expiry_date: form.expiry_date || null, file_path: path, notes: form.notes?.trim() || null,
    }, ['doc_type', 'title'], form.id);
    setSaving(false);
    // Nada de archivos sueltos: ni el nuevo si no se guardó, ni el que se ha sustituido.
    if (!row) { if (file && path) await dropFile(path); showToast(t('error_save'), 'error'); return; }
    if (before?.file_path && before.file_path !== row.file_path) await dropFile(before.file_path);
    setForm(null);
    showToast(t('ap_do_saved'));
  };

  const del = async (d: Doc) => {
    if (!window.confirm(t('ap_delete_ask', { what: d.title }))) return;
    setOpenId(null);
    if (!(await remove(d.id))) { showToast(t('error_save'), 'error'); return; }
    if (d.file_path) await dropFile(d.file_path);
  };

  // El archivo es privado: se abre con un enlace que caduca en cinco minutos.
  // La pestaña se abre dentro del toque; si no, el móvil la bloquea.
  const view = async (d: Doc) => {
    const tab = window.open('', '_blank');
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(d.file_path!, 300);
    if (!data?.signedUrl) { tab?.close(); showToast(t('mc_docs_open_fail'), 'error'); return; }
    if (tab) { tab.opener = null; tab.location.href = data.signedUrl; } else window.location.href = data.signedUrl;
  };

  return (
    <>
      <button type="button" className="rk-cta w-full" onClick={() => edit({ doc_type: TYPES.find((x) => !items.some((d) => d.doc_type === x.value))?.value || 'otro' })}>{t('ap_do_add')}</button>
      <div className="mt-4">
        {list.length === 0 ? <Empty icon="ri-folder-shield-2-line" title={t('mc_docs_empty_title')} text={t('ap_do_empty')} /> : (
          <div className="ap-list">
            {list.map((d) => (
              <Item key={d.id} icon={typeOf(d.doc_type).icon} label={d.title} onClick={() => setOpenId(d.id)}
                hint={<span style={rank(d) === 0 ? { color: 'var(--red-ink)' } : rank(d) === 1 ? { color: 'var(--warn)' } : undefined}>{stateOf(d)}</span>}
                value={d.file_path ? <i aria-label={t('ap_do_has_file')} className="ri-attachment-2" /> : undefined} />
            ))}
          </div>
        )}
      </div>
      <p className="ap-sub mt-4"><i aria-hidden className="ri-lock-line mr-1.5" />{t('ap_do_private')}</p>

      {opened && (
        <RecordSheet title={opened.title} sub={stateOf(opened)} onClose={() => setOpenId(null)} onEdit={() => edit(opened)} onDelete={() => del(opened)}
          footer={opened.file_path ? <button type="button" className="rk-cta w-full" onClick={() => view(opened)}>{t('mc_docs_view_file')}</button> : undefined}
          lines={[
            { label: t('ap_do_type'), text: t(typeOf(opened.doc_type).labelKey) },
            { label: t('mc_docs_f_issue'), text: opened.issue_date && nice(opened.issue_date) },
            { label: t('ap_do_notes'), text: opened.notes },
          ]} />
      )}

      {form && (
        <BottomSheet open onClose={() => setForm(null)} title={t(form.id ? 'ap_do_edit' : 'ap_do_add')}
          footer={<button type="button" className="rk-cta w-full" disabled={saving} onClick={submit}>{t(saving ? 'mc_saving' : 'mc_save')}</button>}>
          <div className="space-y-5">
            <div className="ap-chips">{TYPES.map((x) => <button key={x.value} type="button" aria-pressed={form.doc_type === x.value} onClick={() => put({ doc_type: x.value })}>{t(x.labelKey)}</button>)}</div>
            <Field label={t('mc_docs_f_expiry')} hint={t('ap_do_expiry_hint')}><input type="date" className="ap-input" value={form.expiry_date ?? ''} onChange={(e) => put({ expiry_date: e.target.value })} /></Field>
            <div>
              <p className="ap-legend">{t('ap_do_file')}</p>
              {file || form.file_path ? (
                <div className="rg-file">
                  <i aria-hidden className="ri-file-text-line" />
                  <span>{file ? file.name : t('ap_do_has_file')}</span>
                  <button type="button" className="ap-icon" aria-label={t('mc_docs_f_file_remove')} onClick={() => { setFile(null); put({ file_path: null }); }}><i aria-hidden className="ri-close-line" /></button>
                </div>
              ) : (
                <label className="rk-nav-btn w-full cursor-pointer">
                  <i aria-hidden className="ri-camera-line" />{t('ap_do_pick')}
                  <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    if (f && f.size > MAX_MB * 1048576) { showToast(t('mc_docs_file_too_big'), 'error'); return; }
                    setFile(f);
                  }} />
                </label>
              )}
            </div>
            <details className="ap-fold" open={!!form.id}>
              <summary>{t('ap_more_data')}</summary>
              <div className="space-y-5 pt-2">
                <Field label={t('mc_docs_f_title')}><input className="ap-input" value={form.title ?? ''} maxLength={80} placeholder={t(typeOf(form.doc_type || 'otro').labelKey)} onChange={(e) => put({ title: e.target.value })} /></Field>
                <Field label={t('mc_docs_f_issue')}><input type="date" className="ap-input" value={form.issue_date ?? ''} onChange={(e) => put({ issue_date: e.target.value })} /></Field>
                <Field label={t('ap_do_notes')}><input className="ap-input" value={form.notes ?? ''} maxLength={200} placeholder={t('mc_docs_f_notes_hint')} onChange={(e) => put({ notes: e.target.value })} /></Field>
              </div>
            </details>
          </div>
        </BottomSheet>
      )}
    </>
  );
}
