import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Profile } from '@/lib/supabase';
import { BlockHead, Empty, Field, Item } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import { isoOf } from '@/lib/week';
import { useOwnRows } from '../lib/useOwnRows';
import DayChips from './DayChips';
import RecordSheet, { RowsGate } from './RecordSheet';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

interface Note { id: string; note_date: string; title: string; body: string | null }

const PAGE = 20;
/** Con pocas notas se ven todas de un vistazo: el buscador solo estorbaría. */
const SEARCH_FROM = 8;

/** Libreta técnica: lo que te corrige el entrenador, antes de que se olvide. */
export default function TechniqueNotes({ profile, showToast }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const { items, state, retry, save, remove } = useOwnRows<Note>('technique_notes', profile.id, 'note_date');
  const [form, setForm] = useState<Partial<Note> | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [saving, setSaving] = useState(false);

  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((n) => `${n.title} ${n.body || ''}`.toLowerCase().includes(q)) : items;
  }, [items, query]);

  if (state !== 'ready') return <RowsGate state={state} icon="ri-book-open-line" onRetry={retry} />;

  const day = (iso: string, long?: boolean) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short' });
  const opened = items.find((n) => n.id === openId);

  const submit = async () => {
    if (!form || saving) return;
    if (!form.title?.trim()) { showToast(t('ap_rg_need_title'), 'error'); return; }
    setSaving(true);
    const row = { note_date: form.note_date, title: form.title.trim(), body: form.body?.trim() || null };
    // La tabla pide tipo y origen: la libreta ya no los usa y van con un valor fijo.
    const res = await save(form.id ? row : { ...row, category: 'idea', source: 'propia', tags: null }, ['title', 'note_date'], form.id);
    setSaving(false);
    if (!res.row) { showToast(t('error_save'), 'error'); return; }
    setForm(null);
    showToast(t('mc_tn_saved'));
  };
  const del = async (id: string) => {
    if (!window.confirm(t('ap_rg_confirm_delete'))) return;
    setOpenId(null);
    if (!(await remove(id))) showToast(t('error_save'), 'error');
  };

  return (
    <>
      <button type="button" className="rk-cta w-full" onClick={() => setForm({ note_date: isoOf(new Date()) })}>{t('mc_tn_new')}</button>

      {items.length === 0 ? <div className="mt-4"><Empty icon="ri-book-open-line" title={t('mc_tn_empty')} text={t('mc_tn_subtitle')} /></div> : (
        <>
          <BlockHead title={t('ap_rg_your_notes')} />
          {items.length >= SEARCH_FROM && (
            <input type="search" className="ap-input mb-3" value={query} placeholder={t('mc_tn_search')} aria-label={t('mc_tn_search')} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} />
          )}
          {found.length === 0 ? <p className="ap-sub">{t('mc_tn_no_results')}</p> : (
            <div className="ap-list">
              {found.slice(0, limit).map((n) => <Item key={n.id} icon="ri-sticky-note-line" label={n.title} hint={n.body && <span className="line-clamp-2">{n.body}</span>} value={day(n.note_date)} onClick={() => setOpenId(n.id)} />)}
            </div>
          )}
          {found.length > limit && <button type="button" className="rk-nav-btn w-full mt-4" onClick={() => setLimit((n) => n + PAGE)}>{t('ap_more_items')}</button>}
        </>
      )}

      {opened && (
        <RecordSheet title={opened.title} sub={day(opened.note_date, true)} lines={[{ text: opened.body }]} onClose={() => setOpenId(null)}
          onEdit={() => { setOpenId(null); setForm(opened); }} onDelete={() => del(opened.id)} />
      )}
      {form && (
        <BottomSheet open onClose={() => setForm(null)} title={t(form.id ? 'ap_rg_edit_note' : 'mc_tn_new')}
          footer={<button type="button" className="rk-cta w-full" disabled={saving} onClick={submit}>{saving ? t('mc_saving') : t('mc_save')}</button>}>
          <div className="space-y-5">
            <Field label={t('ap_rg_note_title')}><input className="ap-input" value={form.title ?? ''} maxLength={90} placeholder={t('mc_tn_note_title_ph')} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label={`${t('mc_tn_body')} (${t('mc_optional')})`}><textarea className="ap-input" rows={4} value={form.body ?? ''} maxLength={800} placeholder={t('mc_tn_body_ph')} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
            <DayChips value={form.note_date || isoOf(new Date())} onChange={(d) => setForm({ ...form, note_date: d })} />
          </div>
        </BottomSheet>
      )}
    </>
  );
}
