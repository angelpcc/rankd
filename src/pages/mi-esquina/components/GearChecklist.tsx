import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isoOf } from '@/lib/week';
import BottomSheet from '@/components/base/BottomSheet';
import { BlockHead, Field, Item, SwitchRow } from '@/components/app/ui';
import { useOwnRows } from '../lib/useOwnRows';
import { RowsGate } from './RecordSheet';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

interface GearItem {
  id: string;
  name: string;
  condition: 'good' | 'replace';
  acquired_at: string | null;
  lifespan_months: number | null;
  brand?: string | null;
}

// Lo básico, con lo que suele durar en meses. `name` se guarda tal cual en la
// base; lo que se lee sale de los textos traducidos.
const BASICS: { name: string; labelKey: string; icon: string; months: number }[] = [
  { name: 'Guantes', labelKey: 'mc_gk_gloves', icon: 'ri-boxing-line', months: 18 },
  { name: 'Vendas', labelKey: 'mc_gk_wraps', icon: 'ri-hand-heart-line', months: 6 },
  { name: 'Bucal', labelKey: 'mc_gk_mouthguard', icon: 'ri-emotion-normal-line', months: 12 },
  { name: 'Casco', labelKey: 'mc_gk_headgear', icon: 'ri-shield-line', months: 24 },
  { name: 'Espinilleras', labelKey: 'mc_gk_shinguards', icon: 'ri-footprint-line', months: 24 },
  { name: 'Coquilla', labelKey: 'mc_gk_groin', icon: 'ri-shield-check-line', months: 36 },
  { name: 'Comba', labelKey: 'mc_gk_rope', icon: 'ri-loop-left-line', months: 12 },
  { name: 'Bolsa de deporte', labelKey: 'mc_gk_bag', icon: 'ri-briefcase-line', months: 36 },
];
const DEFAULT_MONTHS = 18;
const MONTHS = [3, 6, 12, 18, 24, 36];
/** Con cuántos días de antelación avisamos. */
const WARN_DAYS = 30;

const basic = (name: string) => BASICS.find((e) => e.name.toLowerCase() === name.toLowerCase());

/** Cuándo toca cambiarlo: compra + lo que dura. */
function dueDate(x: Pick<GearItem, 'acquired_at' | 'lifespan_months'>): Date | null {
  if (!x.acquired_at) return null;
  const d = new Date(`${x.acquired_at}T12:00:00`);
  d.setMonth(d.getMonth() + (x.lifespan_months ?? DEFAULT_MONTHS));
  return d;
}
function daysLeft(x: GearItem): number | null {
  const due = dueDate(x);
  return due && Math.round((due.getTime() - Date.now()) / 86400000);
}
/** Marcado como gastado, o a punto de cumplir su vida útil. */
const needsChange = (x: GearItem) => x.condition === 'replace' || (daysLeft(x) ?? 999) <= WARN_DAYS;

/** Aviso para Hoy: solo sale si hay algo que cambiar. */
export function GearReplacementAlert({ profile, onOpen }: { profile: Profile; onOpen: () => void }) {
  const { t } = useTranslation();
  const [count, setCount] = useState(0);
  useEffect(() => {
    let alive = true;
    supabase.from('gear_items').select('*').eq('fighter_profile_id', profile.id).then(({ data }) => {
      if (alive) setCount(((data || []) as GearItem[]).filter(needsChange).length);
    });
    return () => { alive = false; };
  }, [profile.id]);

  if (count === 0) return null;
  return (
    <button type="button" onClick={onOpen} className="ap-note w-full text-left cursor-pointer">
      <i aria-hidden className="ri-t-shirt-line" />
      <span className="flex-1">{t('mc_gk_alert', { count })}</span>
      <b className="ap-more">{t('ap_review')}</b>
    </button>
  );
}

/** Tu material: se toca lo que tienes y la app avisa cuando toca cambiarlo. */
export default function GearChecklist({ profile, showToast }: Props) {
  const { t, i18n } = useTranslation();
  const { items, state, retry, save, remove } = useOwnRows<GearItem>('gear_items', profile.id, 'acquired_at');
  const [busy, setBusy] = useState(false);
  const [other, setOther] = useState('');
  const [form, setForm] = useState<GearItem | null>(null);

  if (state !== 'ready') return <RowsGate state={state} icon="ri-t-shirt-line" onRetry={retry} />;

  const nameOf = (x: GearItem) => { const b = basic(x.name); return b ? t(b.labelKey) : x.name; };
  const has = (name: string) => items.some((x) => x.name.toLowerCase() === name.toLowerCase());
  const missing = BASICS.filter((b) => !has(b.name));
  const mine = [...items].sort((a, b) => Number(needsChange(b)) - Number(needsChange(a)) || (daysLeft(a) ?? 9999) - (daysLeft(b) ?? 9999));
  // Sin la migración 0034 la marca no existe: el campo no se enseña.
  const brandOn = items.length > 0 && 'brand' in items[0];

  const stateOf = (x: GearItem) => {
    if (x.condition === 'replace') return t('ap_ge_worn');
    const d = daysLeft(x);
    if (d === null) return t('ap_ge_no_date');
    if (d < 0) return t('mc_gk_st_overdue');
    if (d <= WARN_DAYS) return t('mc_gk_st_due', { count: d });
    return t('ap_ge_left', { count: Math.round(d / 30) });
  };

  const add = async (name: string) => {
    const clean = name.trim();
    if (!clean || busy) return;
    if (has(clean)) { showToast(t('mc_gk_err_dup'), 'error'); return; }
    setBusy(true);
    const { row } = await save({ name: clean, condition: 'good', acquired_at: isoOf(new Date()), lifespan_months: basic(clean)?.months ?? DEFAULT_MONTHS }, ['name']);
    setBusy(false);
    if (!row) { showToast(t('error_save'), 'error'); return; }
    setOther('');
  };

  const submit = async () => {
    if (!form) return;
    setBusy(true);
    const { row } = await save({
      condition: form.condition, acquired_at: form.acquired_at || null, lifespan_months: form.lifespan_months ?? DEFAULT_MONTHS,
      ...(brandOn ? { brand: form.brand?.trim() || null } : {}),
    }, ['condition'], form.id);
    setBusy(false);
    if (!row) { showToast(t('error_save'), 'error'); return; }
    setForm(null);
    showToast(t('ap_ge_saved'));
  };

  const drop = async (x: GearItem) => {
    if (!window.confirm(t('ap_delete_ask', { what: nameOf(x) }))) return;
    setForm(null);
    if (!(await remove(x.id))) showToast(t('error_save'), 'error');
  };

  const due = form && dueDate(form);
  const put = (v: Partial<GearItem>) => setForm((f) => f && { ...f, ...v });

  return (
    <>
      {mine.length > 0 && (
        <div className="ap-list">
          {mine.map((x) => (
            <Item key={x.id} icon={basic(x.name)?.icon || 'ri-t-shirt-line'} label={x.brand ? `${nameOf(x)} · ${x.brand}` : nameOf(x)}
              value={<span style={needsChange(x) ? { color: 'var(--warn)' } : undefined}>{stateOf(x)}</span>}
              onClick={() => setForm({ ...x, lifespan_months: x.lifespan_months ?? basic(x.name)?.months ?? DEFAULT_MONTHS })} />
          ))}
        </div>
      )}

      {missing.length > 0 && (
        <>
          {mine.length > 0 ? <BlockHead title={t('ap_ge_missing')} /> : <h2 className="ap-h2">{t('ap_ge_start')}</h2>}
          <p className="ap-sub mb-3">{t('ap_ge_tap')}</p>
          <div className="ap-chips ap-chips--page">
            {missing.map((b) => <button key={b.name} type="button" disabled={busy} onClick={() => add(b.name)}><i aria-hidden className="ri-add-line" />{t(b.labelKey)}</button>)}
          </div>
        </>
      )}

      <form className="mt-6" onSubmit={(e) => { e.preventDefault(); void add(other); }}>
        <label className="ap-legend" htmlFor="gear-other">{t('ap_ge_other')}</label>
        <div className="flex gap-2">
          <input id="gear-other" className="ap-input flex-1 min-w-0" value={other} maxLength={60} placeholder={t('ap_ge_other_ph')} onChange={(e) => setOther(e.target.value)} />
          <button type="submit" className="rk-nav-btn" disabled={busy || !other.trim()}>{t('ap_ag_add')}</button>
        </div>
      </form>

      {form && (
        <BottomSheet open onClose={() => setForm(null)} title={nameOf(form)}
          footer={(
            <div className="space-y-2">
              <button type="button" className="rk-cta w-full" disabled={busy} onClick={submit}>{t('mc_save')}</button>
              <button type="button" className="rk-nav-btn w-full" onClick={() => drop(form)}>{t('ap_ge_drop')}</button>
            </div>
          )}>
          <div className="space-y-5">
            <div className="ap-list ap-list--raised"><SwitchRow label={t('ap_ge_is_worn')} on={form.condition === 'replace'} onChange={(v) => put({ condition: v ? 'replace' : 'good' })} /></div>
            <Field label={t('mc_gk_since')}><input type="date" className="ap-input" value={form.acquired_at ?? ''} max={isoOf(new Date())} onChange={(e) => put({ acquired_at: e.target.value || null })} /></Field>
            <div>
              <p className="ap-legend">{t('ap_ge_every')}</p>
              <div className="ap-chips">{MONTHS.map((m) => <button key={m} type="button" aria-pressed={form.lifespan_months === m} onClick={() => put({ lifespan_months: m })}>{t('mc_gk_months', { count: m })}</button>)}</div>
              {due && <p className="ap-sub mt-3">{t('mc_gk_due_on', { date: due.toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) })}</p>}
            </div>
            {brandOn && <Field label={t('mc_gk_brand')}><input className="ap-input" value={form.brand ?? ''} maxLength={40} placeholder={t('mc_gk_brand_ph')} onChange={(e) => put({ brand: e.target.value })} /></Field>}
          </div>
        </BottomSheet>
      )}
    </>
  );
}
