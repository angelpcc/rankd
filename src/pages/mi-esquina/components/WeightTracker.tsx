import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { fmtDecimal } from '@/lib/formatNumber';
import { shortestPeriod, sinceOf } from '@/lib/periods';
import { isoOf } from '@/lib/week';
import { ShellLoading } from '@/components/app/AppShell';
import { PeriodChips, TrendLine } from '@/components/app/charts';
import { Backdrop } from '@/components/app/Tiles';
import { BlockHead, Empty, Item } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import { guardarPesoHoy } from '../lib/quickLog';
import { buildCutPlan } from '../lib/weightCut';
import WeightCutPlanner from './WeightCutPlanner';
import WeightGoalSheet, { type WeightGoal } from './WeightGoalSheet';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** 'pro' = dar el peso de una categoría en una fecha; 'hobby' = objetivo personal. */
  mode?: 'pro' | 'hobby';
}
interface Entry { id: string; weight_kg: number; entry_date: string }

const FIRST = 5;
const PAGE = 20;
const diff = (a: number, b: number) => +(a - b).toFixed(1);
const signed = (n: number) => `${n > 0 ? '+' : '−'}${fmtDecimal(Math.abs(n))}`;

/** Peso: cuánto pesas, cuánto falta y apuntar el de hoy. */
export default function WeightTracker({ profile, showToast, mode = 'pro' }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const isPro = mode === 'pro';
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [weights, setWeights] = useState<Entry[]>([]);
  const [goal, setGoal] = useState<WeightGoal>({ target: null, label: null, date: null, water: 2500 });
  const [input, setInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [period, setPeriod] = useState<number | null | undefined>(undefined);
  const [limit, setLimit] = useState(FIRST);
  const [sheet, setSheet] = useState<'goal' | 'plan' | null>(null);
  const field = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const [w, g] = await Promise.all([
      supabase.from('weight_entries').select('id, weight_kg, entry_date')
        .eq('fighter_profile_id', profile.id).order('entry_date', { ascending: false }).limit(400),
      supabase.from('nutrition_goals').select('*').eq('fighter_profile_id', profile.id).maybeSingle(),
    ]);
    if (w.error && !isMissingTable(w.error)) { setState('error'); return; }
    setWeights(((w.data || []) as Entry[]).map((x) => ({ ...x, weight_kg: Number(x.weight_kg) })));
    const r = g.data as Record<string, unknown> | null;
    setGoal({
      target: r?.target_weight_kg != null ? Number(r.target_weight_kg) : null,
      label: (r?.weight_class_label as string | null) ?? null,
      date: (r?.weigh_in_date as string | null) ?? null,
      water: Number(r?.daily_water_goal_ml) || 2500,
    });
    setState('ready');
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const used = period !== undefined ? period : shortestPeriod(weights.map((w) => w.entry_date), 28);
  const series = useMemo(() => weights.filter((w) => w.entry_date >= sinceOf(used)).reverse()
    .map((w) => ({ label: new Date(`${w.entry_date}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' }), v: w.weight_kg })), [weights, used, locale]);

  if (state === 'loading') return <ShellLoading />;
  if (state === 'error') return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={() => { setState('loading'); void load(); }} />;

  const today = isoOf(new Date());
  const now = weights[0] ?? null;
  const daysTo = (iso: string) => Math.round((new Date(`${iso}T12:00:00`).getTime() - new Date().setHours(12, 0, 0, 0)) / 86400000);
  const ago = (iso: string) => { const n = -daysTo(iso); return n <= 0 ? t('mc_today') : n === 1 ? t('ap_str_yesterday') : t('ap_str_days_ago', { n }); };
  const change = weights.length > 1 ? diff(weights[0].weight_kg, weights[1].weight_kg) : 0;

  const left = now && goal.target !== null ? diff(now.weight_kg, goal.target) : null;
  const start = weights.length > 1 ? weights[weights.length - 1].weight_kg : null;
  const toDo = start !== null && goal.target !== null ? start - goal.target : 0;
  const pct = left === null || Math.abs(toDo) < 0.1 ? null : Math.min(100, Math.max(0, ((toDo - left) / toDo) * 100));
  // Dar un peso es no pasarse; un cambio físico es llegar, suba o baje.
  const reached = left !== null && (goal.date || goal.label ? left <= 0 : Math.abs(left) < 0.1 || pct === 100);

  const weighIn = goal.date && daysTo(goal.date) >= 0 ? daysTo(goal.date) : null;
  const plan = buildCutPlan(now?.weight_kg ?? null, goal.target, goal.date);
  const goalHint = goal.target === null ? t('ap_w_goal_none')
    : goal.date && weighIn === null ? t('ap_w_past')
    : weighIn !== null ? t(weighIn === 0 ? 'ap_w_weigh_today' : 'ap_w_weigh_in', { count: weighIn })
    : goal.label ?? undefined;

  const save = async () => {
    if (!input.trim()) { field.current?.focus(); return; }
    const kg = parseFloat(input.replace(',', '.'));
    if (!(kg >= 20 && kg <= 250)) { showToast(t('ap_w_bad'), 'error'); return; }
    setSaving(true);
    const ok = await guardarPesoHoy(profile.id, kg).catch(() => false);
    setSaving(false);
    if (!ok) { showToast(t('error_save'), 'error'); return; }
    const prev = weights.find((w) => w.entry_date !== today);
    const d = prev ? diff(kg, prev.weight_kg) : 0;
    showToast(d ? t('mc_ql_weight_saved_delta', { n: fmtDecimal(kg), d: signed(d) }) : t('mc_ql_weight_saved', { n: fmtDecimal(kg) }));
    setInput('');
    field.current?.blur();
    void load();
  };

  const remove = async (w: Entry) => {
    if (!window.confirm(t('ap_w_delete', { n: fmtDecimal(w.weight_kg), when: ago(w.entry_date) }))) return;
    const { error } = await supabase.from('weight_entries').delete().eq('id', w.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setWeights((prev) => prev.filter((x) => x.id !== w.id));
  };

  return (
    <>
      {!now ? <Empty icon="ri-scales-3-line" image="bascula" title={t('mc_w_empty')} text={t('mc_w_empty_hint')} /> : (
        <section className="ap-prog ti-on" style={{ marginTop: 0 }}>
          <p><strong>{fmtDecimal(now.weight_kg)}</strong> kg{change !== 0 && <b>{signed(change)} kg</b>}</p>
          <small className="first-letter:uppercase">{ago(now.entry_date)}</small>
          {left !== null && (
            <div className="pw-goal">
              {pct !== null && <span className="pw-bar"><i style={{ width: `${pct}%` }} /></span>}
              <p><span>{t('ap_w_goal', { n: fmtDecimal(goal.target!) })}</span><b data-ok={reached || undefined}>{reached ? t('ap_w_done') : t('ap_w_left', { n: fmtDecimal(Math.abs(left)) })}</b></p>
            </div>
          )}
          <Backdrop image="bascula" />
        </section>
      )}

      <form className="pw-form" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <label htmlFor="pw-today" className="ap-legend">{t('mc_w_today')}</label>
        <input id="pw-today" ref={field} className="ap-input ap-input--num" inputMode="decimal" autoComplete="off" value={input}
          placeholder={now ? fmtDecimal(now.weight_kg) : '70'} onChange={(e) => setInput(e.target.value.replace(/[^\d.,]/g, '').slice(0, 5))} />
        <button type="submit" className="rk-cta" disabled={saving}>{saving ? t('mc_saving') : t('mc_save')}</button>
      </form>

      {plan?.verdict === 'aggressive' && <p className="ap-note mt-3"><i aria-hidden className="ri-error-warning-line" /><span>{t('mc_wc_verdict_aggressive')}</span></p>}

      <div className="ap-list mt-4">
        <Item icon="ri-flag-line" label={goal.label || t(goal.target === null ? 'ap_w_set_goal' : 'mc_w_target')} hint={goalHint}
          value={goal.target !== null ? `${fmtDecimal(goal.target)} kg` : undefined} onClick={() => setSheet('goal')} />
        {isPro && plan && <Item icon="ri-route-line" label={t('ap_w_plan')} hint={plan.perWeek !== null ? t('mc_w_pace_week', { n: fmtDecimal(plan.perWeek) }) : t('mc_wc_step_final')} onClick={() => setSheet('plan')} />}
      </div>

      {weights.length > 1 && (
        <>
          <BlockHead title={t('ap_w_chart')} />
          <div className="ap-prog" style={{ marginTop: 0 }}>
            {series.length > 1 ? (
              <>
                <small style={{ marginTop: 0 }}>{t('ap_w_since', { d: series[series.length - 1].v === series[0].v ? '0' : signed(diff(series[series.length - 1].v, series[0].v)), date: series[0].label })}</small>
                <TrendLine data={series} unit="kg" goal={goal.target} />
              </>
            ) : <small>{t('mc_w_no_chart_range')}</small>}
          </div>
          <PeriodChips value={used} onChange={setPeriod} />
        </>
      )}
      {weights.length === 1 && <p className="ap-sub mt-4">{t('ap_w_one')}</p>}

      {weights.length > 0 && (
        <>
          <BlockHead title={t('mc_w_history')} />
          <div className="ap-list">
            {weights.slice(0, limit).map((w, i) => {
              const d = weights[i + 1] ? diff(w.weight_kg, weights[i + 1].weight_kg) : 0;
              return (
                <div key={w.id} className="ap-item" style={{ cursor: 'default' }}>
                  <span className="ap-item-text">
                    <span>{fmtDecimal(w.weight_kg)} kg</span>
                    <small className="first-letter:uppercase">{new Date(`${w.entry_date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</small>
                  </span>
                  {d !== 0 && <span className="ap-item-value">{signed(d)}</span>}
                  <button type="button" className="ap-icon" style={{ color: 'var(--muted)' }} aria-label={`${t('mc_delete')} ${fmtDecimal(w.weight_kg)} kg`} onClick={() => remove(w)}><i aria-hidden className="ri-delete-bin-line" /></button>
                </div>
              );
            })}
          </div>
          {weights.length > limit && <button type="button" className="rk-nav-btn w-full mt-4" onClick={() => setLimit((n) => (n === FIRST ? PAGE : n + PAGE))}>{t('ap_more_items')}</button>}
        </>
      )}

      {sheet === 'goal' && <WeightGoalSheet profileId={profile.id} goal={goal} isPro={isPro} showToast={showToast} onClose={() => setSheet(null)} onSaved={(g) => { setGoal(g); setSheet(null); }} />}
      {plan && <BottomSheet open={sheet === 'plan'} onClose={() => setSheet(null)} title={t('ap_w_plan')}><WeightCutPlanner plan={plan} /></BottomSheet>}
    </>
  );
}
