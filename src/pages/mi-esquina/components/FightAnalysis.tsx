import { useState } from 'react';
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

interface Fight {
  id: string;
  fight_date: string | null;
  opponent: string | null;
  event_name: string | null;
  result: string | null;
  method: string | null;
  performance: number | null;
  what_worked: string | null;
  what_didnt: string | null;
  lessons: string | null;
  opponent_notes: string | null;
}

const RESULTS = [
  { value: 'win', key: 'mc_fa_result_win', icon: 'ri-trophy-line' },
  { value: 'loss', key: 'mc_fa_result_loss', icon: 'ri-close-circle-line' },
  { value: 'draw', key: 'mc_fa_result_draw', icon: 'ri-scales-3-line' },
  { value: 'nc', key: 'mc_fa_result_nc', icon: 'ri-question-line' },
];
const resultOf = (v: string | null) => RESULTS.find((r) => r.value === v) ?? RESULTS[3];
const PAGE = 20;
const TEXTS = [
  ['what_worked', 'mc_fa_worked', 'mc_fa_worked_ph'],
  ['what_didnt', 'mc_fa_didnt', 'mc_fa_didnt_ph'],
  ['lessons', 'mc_fa_lessons', 'mc_fa_lessons_ph'],
] as const;

/**
 * Combates: el cuaderno privado de cada pelea. Va SEPARADO del récord público
 * a propósito: aquí se apunta qué falló y cómo pelea el rival.
 */
export default function FightAnalysis({ profile, showToast }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const { items, state, retry, save, remove } = useOwnRows<Fight>('fight_analyses', profile.id, 'fight_date');
  const [form, setForm] = useState<Partial<Fight> | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [saving, setSaving] = useState(false);

  if (state !== 'ready') return <RowsGate state={state} icon="ri-sword-line" onRetry={retry} />;

  const day = (iso: string | null, long?: boolean) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString(locale, long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', year: '2-digit' }) : '');
  const name = (f: Fight) => (f.opponent ? `${t('mc_fa_vs')} ${f.opponent}` : f.event_name || t('mc_fa_no_opponent'));
  const opened = items.find((f) => f.id === openId);
  const toFix = items.filter((f) => f.lessons?.trim()).slice(0, 3);
  const put = (patch: Partial<Fight>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async () => {
    if (!form || saving) return;
    setSaving(true);
    const txt = (v?: string | null) => v?.trim() || null;
    const res = await save({
      fight_date: form.fight_date || null, result: form.result, opponent: txt(form.opponent), event_name: txt(form.event_name), method: txt(form.method),
      performance: form.performance ?? null, what_worked: txt(form.what_worked), what_didnt: txt(form.what_didnt), lessons: txt(form.lessons), opponent_notes: txt(form.opponent_notes),
    }, ['fight_date', 'result'], form.id);
    setSaving(false);
    if (!res.row) { showToast(t('error_save'), 'error'); return; }
    setForm(null);
    showToast(t('mc_fa_saved'));
  };
  const del = async (id: string) => {
    if (!window.confirm(t('ap_rg_confirm_delete'))) return;
    setOpenId(null);
    if (!(await remove(id))) showToast(t('error_save'), 'error');
  };

  return (
    <>
      <button type="button" className="rk-cta w-full" onClick={() => setForm({ fight_date: isoOf(new Date()), result: 'win' })}>{t('mc_fa_new')}</button>
      <p className="ap-sub mt-3"><i aria-hidden className="ri-lock-line mr-1.5" />{t('mc_fa_private_note')}</p>

      {items.length === 0 ? <div className="mt-4"><Empty icon="ri-sword-line" title={t('mc_fa_empty')} text={t('mc_fa_empty_desc')} /></div> : (
        <>
          {toFix.length > 0 && (
            <>
              <BlockHead title={t('mc_fa_review_title')} />
              <div className="ap-list">{toFix.map((f) => <Item key={f.id} icon="ri-focus-2-line" label={f.lessons} hint={`${name(f)} · ${day(f.fight_date)}`} onClick={() => setOpenId(f.id)} />)}</div>
            </>
          )}
          <BlockHead title={t('ap_rg_history')} />
          <div className="ap-list">
            {items.slice(0, limit).map((f) => (
              <Item key={f.id} icon={resultOf(f.result).icon} label={name(f)} hint={[t(resultOf(f.result).key), f.method].filter(Boolean).join(' · ')} value={day(f.fight_date)} onClick={() => setOpenId(f.id)} />
            ))}
          </div>
          {items.length > limit && <button type="button" className="rk-nav-btn w-full mt-4" onClick={() => setLimit((n) => n + PAGE)}>{t('ap_more_items')}</button>}
        </>
      )}

      {opened && (
        <RecordSheet title={name(opened)} onClose={() => setOpenId(null)}
          sub={[t(resultOf(opened.result).key), opened.method, day(opened.fight_date, true), opened.opponent && opened.event_name].filter(Boolean).join(' · ')}
          lines={[...TEXTS.map(([k, label]) => ({ label: t(label), text: opened[k] })), { label: t('mc_fa_opp_notes'), text: opened.opponent_notes }, { label: t('mc_fa_performance'), text: opened.performance ? `${opened.performance} / 5` : null }]}
          onEdit={() => { setOpenId(null); setForm(opened); }} onDelete={() => del(opened.id)} />
      )}
      {form && (
        <BottomSheet open onClose={() => setForm(null)} title={t(form.id ? 'ap_rg_edit_fight' : 'mc_fa_new')}
          footer={<button type="button" className="rk-cta w-full" disabled={saving} onClick={submit}>{saving ? t('mc_saving') : t('mc_save')}</button>}>
          <div className="space-y-5">
            <DayChips value={form.fight_date || isoOf(new Date())} onChange={(d) => put({ fight_date: d })} />
            <div>
              <p className="ap-legend">{t('mc_fa_result')}</p>
              <div className="ap-chips">{RESULTS.map((r) => <button key={r.value} type="button" aria-pressed={form.result === r.value} onClick={() => put({ result: r.value })}>{t(r.key)}</button>)}</div>
            </div>
            <Field label={t('mc_fa_opponent')}><input className="ap-input" value={form.opponent ?? ''} maxLength={60} placeholder={t('mc_fa_opponent_ph')} onChange={(e) => put({ opponent: e.target.value })} /></Field>
            {TEXTS.map(([k, label, ph]) => (
              <Field key={k} label={t(label)}><textarea className="ap-input" rows={2} value={form[k] ?? ''} maxLength={500} placeholder={t(ph)} onChange={(e) => put({ [k]: e.target.value })} /></Field>
            ))}
            <details className="ap-fold" open={!!(form.id && (form.method || form.event_name || form.opponent_notes || form.performance))}>
              <summary>{t('ap_more_data')}</summary>
              <div className="space-y-5 pt-2">
                <Field label={t('mc_fa_method')}><input className="ap-input" value={form.method ?? ''} maxLength={40} placeholder={t('mc_fa_method_ph')} onChange={(e) => put({ method: e.target.value })} /></Field>
                <Field label={t('mc_fa_event')}><input className="ap-input" value={form.event_name ?? ''} maxLength={80} placeholder={t('mc_fa_event_ph')} onChange={(e) => put({ event_name: e.target.value })} /></Field>
                <Field label={t('mc_fa_opp_notes')}><textarea className="ap-input" rows={2} value={form.opponent_notes ?? ''} maxLength={500} placeholder={t('mc_fa_opp_notes_ph')} onChange={(e) => put({ opponent_notes: e.target.value })} /></Field>
                <div>
                  <p className="ap-legend">{t('mc_fa_performance')}</p>
                  <div className="ap-chips ap-chips--fit">{[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" aria-pressed={form.performance === v} onClick={() => put({ performance: form.performance === v ? null : v })}>{v}</button>)}</div>
                </div>
              </div>
            </details>
          </div>
        </BottomSheet>
      )}
    </>
  );
}
