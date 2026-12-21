import '../agenda.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingTable, isMissingColumn } from '@/lib/dbState';
import { leerUnidad } from '@/lib/units';
import { addDays, isoOf, mondayOf } from '@/lib/week';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Item, Switch } from '@/components/app/ui';
import AgendaAddSheet from './AgendaAddSheet';
import AgendaItemSheet from './AgendaItemSheet';
import StrengthPlanBuilder from './StrengthPlanBuilder';
import RoutineRunner from './RoutineRunner';
import { useActivityLauncher } from './useActivityLauncher';
import { activeSupplementsOn } from '../lib/supplements';
import { loadRoutineById, saveRoutineSession, touchRoutine, type LoggedSet, type Routine, type RoutineDay } from '../lib/routines';
import { reconcileDayTicks } from '../lib/planTicks';
import { KIND_META, KIND_ORDER, activityKindCfg, summarizeItem, type ActivityPayload, type DayPlanItem, type DayPlanKind, type StrengthPayload } from '../lib/dayPlan';
import {
  EMPTY_LOG, counts, isOptional, itemLines, logLines, logsByDate,
  type DayLog, type LoggedAct, type LoggedMeal, type LoggedStr,
} from '../lib/agendaView';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** 'hobby' no tiene pesaje ni combate. */
  mode?: 'pro' | 'hobby';
  /** Registrar lo que se hizo: es de Progreso › Actividad. */
  onGoActivity: (date?: string, kind?: string) => void;
  onGoStrength: (date?: string) => void;
  /** Abrir el temporizador con un entreno de boxeo ya configurado. */
  onGoBoxing?: (boxingId: string) => void;
  /** Algo ha cambiado de estado: Hoy lee la misma tabla y tiene que releer. */
  onLogged?: () => void;
  /** Día con el que abrir (viene de la semana de Hoy). Sin él, hoy. */
  initialDate?: string;
}

type View = 'day' | 'week' | 'month';
interface CompEvent { id: string; event_date: string; kind: 'fight' | 'weigh_in'; title: string }
/** Suplemento de la rutina, con su vigencia (migración 0048). */
interface UserSupp {
  id: string; supplement_id: string | null; custom_name: string | null;
  time_of_day: string | null; slot: string | null; started_on?: string | null; ended_on?: string | null;
}

const at = (iso: string) => new Date(`${iso}T12:00:00`);

/** La Agenda: la semana arriba y, debajo, lo que toca y lo que hiciste ese día. */
export default function WeeklyAgenda({ profile, showToast, mode = 'pro', onGoActivity, onGoStrength, onGoBoxing, onLogged, initialDate }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const unit = leerUnidad(profile.id);
  const today = isoOf(new Date());

  const [view, setView] = useState<View>('day');
  const [day, setDay] = useState(initialDate || today);
  const [items, setItems] = useState<DayPlanItem[]>([]);
  const [comp, setComp] = useState<CompEvent[]>([]);
  const [logs, setLogs] = useState<Map<string, DayLog>>(new Map());
  const [supps, setSupps] = useState<UserSupp[]>([]);
  const [suppNames, setSuppNames] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  const [sheet, setSheet] = useState<'add' | 'strength' | 'past' | 'options' | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [wipe, setWipe] = useState<{ from: boolean; kind: DayPlanKind | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [runner, setRunner] = useState<{ item: DayPlanItem; routine: Routine; day: RoutineDay } | null>(null);

  const load = useCallback(async () => {
    // `session_slot` viene de la 0033: sin ella se pierde la franja, no el resumen.
    const strQuery = (cols: string) => supabase.from('strength_sets').select(cols).eq('fighter_profile_id', profile.id);
    const [planRes, compRes, actRes, strFirst, weightRes, mealRes, suppRes, catRes] = await Promise.all([
      supabase.from('day_plan_items').select('*').eq('fighter_profile_id', profile.id).order('plan_date', { ascending: true }),
      supabase.from('planned_events').select('id, event_date, kind, title').eq('fighter_profile_id', profile.id).in('kind', ['fight', 'weigh_in']),
      supabase.from('activity_sessions').select('id, session_date, kind, duration_min, rounds').eq('fighter_profile_id', profile.id),
      strQuery('session_date, muscle_group, exercise_label, session_slot'),
      supabase.from('weight_entries').select('entry_date, weight_kg').eq('fighter_profile_id', profile.id),
      supabase.from('meal_entries').select('entry_date, meal_type, description').eq('fighter_profile_id', profile.id),
      supabase.from('user_supplements').select('*').eq('fighter_profile_id', profile.id),
      supabase.from('common_supplements').select('id, name'),
    ]);
    if (isMissingTable(planRes.error)) { setUnavailable(true); setLoading(false); return; }
    const strRes = isMissingColumn(strFirst.error) ? await strQuery('session_date, muscle_group, exercise_label') : strFirst;
    setItems((planRes.data || []) as DayPlanItem[]);
    setComp((compRes.data || []) as CompEvent[]);
    setLogs(logsByDate((actRes.data || []) as LoggedAct[], (strRes.data || []) as unknown as LoggedStr[],
      (weightRes.data || []) as { entry_date: string; weight_kg: number }[], (mealRes.data || []) as LoggedMeal[]));
    setSupps((suppRes.data || []) as UserSupp[]);
    setSuppNames(new Map(((catRes.data || []) as { id: string; name: string }[]).map((c) => [c.id, c.name])));
    setLoading(false);
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const byDate = useMemo(() => {
    const m = new Map<string, DayPlanItem[]>();
    items.forEach((e) => m.set(e.plan_date, [...(m.get(e.plan_date) || []), e]));
    m.forEach((list) => list.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)));
    return m;
  }, [items]);

  const launcher = useActivityLauncher({
    profile, showToast, onGoBoxing, onLogManual: onGoActivity,
    onDone: () => { void load(); onLogged?.(); },
  });
  const launch = launcher.abrir;

  // ── Cambios en el plan ──
  const addItem = async (kind: DayPlanKind, payload: DayPlanItem['payload']) => {
    const { data, error } = await supabase.from('day_plan_items')
      .insert({ fighter_profile_id: profile.id, plan_date: day, kind, payload, source: 'manual' }).select().maybeSingle();
    if (error || !data) { showToast(t('error_save'), 'error'); return; }
    setItems((p) => [...p, data as DayPlanItem]);
    setSheet(null);
    showToast(t('mc_dp_added'));
    onLogged?.();
  };

  const setCompleted = async (id: string, value: boolean) => {
    setItems((p) => p.map((x) => (x.id === id ? { ...x, completed: value } : x)));
    const { error } = await supabase.from('day_plan_items').update({ completed: value }).eq('id', id);
    if (error) { showToast(t('error_save'), 'error'); void load(); return; }
    onLogged?.();
  };

  /** Cambia solo la fecha: conserva el contenido y pierde la marca de hecho. */
  const moveItem = async (item: DayPlanItem, date: string) => {
    setOpenId(null);
    if (item.plan_date === date) return;
    const { error } = await supabase.from('day_plan_items').update({ plan_date: date, completed: false }).eq('id', item.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setItems((list) => list.map((i) => (i.id === item.id ? { ...i, plan_date: date, completed: false } : i)));
    showToast(t('mc_ag_moved'));
    onLogged?.();
  };

  const removeItem = async (item: DayPlanItem) => {
    if (!window.confirm(t('ap_delete_ask', { what: summarizeItem(item, t) }))) return;
    setOpenId(null);
    const { error } = await supabase.from('day_plan_items').delete().eq('id', item.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setItems((p) => p.filter((x) => x.id !== item.id));
    showToast(t('mc_ag_item_removed'));
    onLogged?.();
  };

  const monday = mondayOf(at(day));
  const week = Array.from({ length: 7 }, (_, i) => isoOf(addDays(monday, i)));

  /** Duplica el plan de la semana anterior (nunca lo registrado), sin marcar. */
  const copyPrevWeek = async () => {
    const from = isoOf(addDays(monday, -7));
    const source = items.filter((i) => i.plan_date >= from && i.plan_date < week[0] && i.source !== 'logged');
    if (source.length === 0) { showToast(t('mc_ag_dup_empty'), 'error'); return; }
    setBusy(true);
    const { data, error } = await supabase.from('day_plan_items').insert(source.map((i) => ({
      fighter_profile_id: profile.id, plan_date: isoOf(addDays(at(i.plan_date), 7)), kind: i.kind, payload: i.payload, source: 'manual', completed: false,
    }))).select();
    setBusy(false);
    if (error || !data) { showToast(t('error_save'), 'error'); return; }
    setItems((list) => [...list, ...(data as DayPlanItem[])]);
    setSheet(null);
    showToast(t('mc_ag_dup_done', { n: data.length }));
    onLogged?.();
  };

  /** Lo que se puede vaciar: lo PENDIENTE. Lo hecho y lo registrado es historial. */
  const pending = (from: boolean) => items.filter((i) => !i.completed && i.source !== 'logged' && (from ? i.plan_date >= day : i.plan_date === day));
  const doWipe = async () => {
    if (!wipe) return;
    setBusy(true);
    let q = supabase.from('day_plan_items').delete().eq('fighter_profile_id', profile.id).eq('completed', false).neq('source', 'logged');
    if (wipe.kind) q = q.eq('kind', wipe.kind);
    const { error } = await (wipe.from ? q.gte('plan_date', day) : q.eq('plan_date', day));
    setBusy(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    showToast(t(wipe.from ? 'mc_ag_wiped_from' : 'mc_ag_wiped_day'));
    setWipe(null);
    void load();
    onLogged?.();
  };

  /**
   * Abre lo que resuelve un bloque: con rutina o guion detrás se entrena aquí
   * mismo; sin ellos (o si la rutina se borró), se va a registrarlo.
   */
  const run = async (item: DayPlanItem) => {
    setOpening(true);
    try {
      if (item.kind === 'strength') {
        const p = item.payload as StrengthPayload;
        if (p.routine_id) {
          const routine = await loadRoutineById(profile.id, p.routine_id);
          const d = routine?.days.find((x) => x.id === p.routine_day_id) ?? routine?.days[0] ?? null;
          if (routine && d && d.exercises.length > 0) { setOpenId(null); setRunner({ item, routine, day: d }); return; }
          if (!routine) showToast(t('mc_ag_run_missing'), 'error');
        }
        onGoStrength(item.plan_date);
        return;
      }
      await launch({ id: item.id, planDate: item.plan_date, payload: item.payload as ActivityPayload, source: item.source });
      setOpenId(null);
    } finally { setOpening(false); }
  };

  const finishRoutine = async (date: string, slot: string | null, sets: LoggedSet[]) => {
    if (!runner) return;
    setBusy(true);
    const res = await saveRoutineSession(profile.id, date, slot, sets);
    setBusy(false);
    if (!res.ok) { showToast(t('error_save'), 'error'); return; }
    const { item, routine } = runner;
    setRunner(null);
    void touchRoutine(profile.id, routine);
    await setCompleted(item.id, true);
    void reconcileDayTicks(profile.id, date).then(() => { void load(); onLogged?.(); });
    showToast(t('mc_ag_run_done'));
  };

  if (loading) return <ShellLoading />;
  if (unavailable) return <Empty icon="ri-calendar-line" title={t('mc_coming_soon_title')} text={t('mc_coming_soon_desc')} />;

  const long = (iso: string) => at(iso).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const dowShort = (iso: string) => at(iso).toLocaleDateString(locale, { weekday: 'short' }).replace('.', '');
  const eventsOn = (iso: string) => (mode === 'pro' ? comp.filter((e) => e.event_date === iso) : []);
  const eventIcon = (e: CompEvent) => (e.kind === 'fight' ? 'ri-sword-line' : 'ri-scales-2-line');
  const openDay = (iso: string) => { setDay(iso); setView('day'); };
  const open = items.find((i) => i.id === openId);
  const isPast = day < today;

  const trained = (iso: string) => {
    const l = logs.get(iso);
    return !!l && (l.acts.length > 0 || l.strength.length > 0);
  };

  return (
    <>
      <Switch<View> value={view} onChange={setView}
        items={[{ id: 'day', label: t('mc_ag_view_day') }, { id: 'week', label: t('mc_ag_view_week') }, { id: 'month', label: t('mc_ag_view_month') }]} />

      {view !== 'month' && (
        <div className="ag-nav">
          <button type="button" className="ap-icon" aria-label={t('ap_prev_week')} onClick={() => setDay(isoOf(addDays(at(day), -7)))}><i aria-hidden className="ri-arrow-left-s-line" /></button>
          <button type="button" className="ap-more" style={{ margin: 0 }} disabled={day === today} onClick={() => setDay(today)}>
            {week.includes(today) ? t('ap_this_week')
              : `${at(week[0]).toLocaleDateString(locale, { day: 'numeric', month: 'short' })} – ${at(week[6]).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}`}
          </button>
          <button type="button" className="ap-icon" aria-label={t('ap_next_week')} onClick={() => setDay(isoOf(addDays(at(day), 7)))}><i aria-hidden className="ri-arrow-right-s-line" /></button>
        </div>
      )}

      {view === 'day' && (
        <>
          <div className="wk">
            {week.map((iso) => (
              <button key={iso} type="button" aria-current={iso === day ? 'date' : undefined} aria-label={long(iso)} onClick={() => setDay(iso)}
                data-past={iso <= today} data-active={trained(iso)} data-plan={(byDate.get(iso) || []).some((i) => counts(i) && !i.completed)}>
                <span>{dowShort(iso)}</span><strong>{at(iso).getDate()}</strong><i aria-hidden />
              </button>
            ))}
          </div>
          <DayBody
            title={day === today ? `${t('mc_today')}, ${long(day)}` : long(day)}
            items={byDate.get(day) || []} events={eventsOn(day)} past={isPast}
            done={logLines(logs.get(day) || EMPTY_LOG, t, locale)}
            supps={activeSupplementsOn(supps, day).slice().sort((a, b) => (a.time_of_day || '99').localeCompare(b.time_of_day || '99'))
              .map((s) => s.custom_name || suppNames.get(s.supplement_id || '') || '').filter(Boolean)}
            unit={unit} onOpen={(i) => setOpenId(i.id)} onTick={(i) => setCompleted(i.id, !i.completed)}
            onOptions={() => setSheet('options')} />
          <button type="button" className="ag-add" onClick={() => setSheet(isPast ? 'past' : 'add')}><i aria-hidden className="ri-add-line" />{t(isPast ? 'ap_ag_log_done' : 'ap_ag_add_day')}</button>
        </>
      )}

      {view === 'week' && (
        <>
          <WeekFigures items={items.filter((i) => week.includes(i.plan_date) && counts(i))} />
          <div className="ap-list">
            {week.map((iso) => {
              const list = byDate.get(iso) || [];
              const done = list.length ? [] : logLines(logs.get(iso) || EMPTY_LOG, t, locale).filter((l) => l.icon !== 'ri-scales-2-line');
              const rows = [
                ...eventsOn(iso).map((e) => ({ key: e.id, icon: eventIcon(e), text: e.title, done: false })),
                ...list.map((i) => ({ key: i.id, icon: i.completed ? 'ri-check-line' : itemLines(i, t, unit).icon, text: summarizeItem(i, t, true), done: i.completed })),
                ...done.map((l, n) => ({ key: `l${n}`, icon: 'ri-check-line', text: l.title, done: true })),
              ];
              return (
                <button key={iso} type="button" className="ap-day ag-day" data-today={iso === today || undefined} onClick={() => openDay(iso)}>
                  <span className="ap-day-date"><span>{dowShort(iso)}</span><strong>{at(iso).getDate()}</strong></span>
                  <span className="ag-day-rows">
                    {rows.length === 0 && <span className="ag-free">{t('mc_wp_free_day')}</span>}
                    {rows.slice(0, 3).map((r) => <span key={r.key} data-done={r.done || undefined}><i aria-hidden className={r.icon} /><span>{r.text}</span></span>)}
                    {rows.length > 3 && <span className="ag-free">{t('mc_ag_more_count', { n: rows.length - 3 })}</span>}
                  </span>
                  <i aria-hidden className="ri-arrow-right-s-line" />
                </button>
              );
            })}
          </div>
          <button type="button" className="rk-nav-btn w-full mt-4" disabled={busy} onClick={copyPrevWeek}>{busy ? t('mc_saving') : t('mc_ag_dup_prev_week')}</button>
        </>
      )}

      {view === 'month' && (
        <Month day={day} today={today} locale={locale} onMonth={setDay} onDay={openDay}
          mark={(iso) => ({ event: eventsOn(iso)[0] ? eventIcon(eventsOn(iso)[0]) : undefined, done: trained(iso), plan: (byDate.get(iso) || []).some((i) => counts(i) && !i.completed) })} />
      )}

      {/* ── Hojas ── */}
      {sheet === 'add' && <AgendaAddSheet when={long(day)} onClose={() => setSheet(null)} onStrength={() => setSheet('strength')} onSubmit={addItem} />}
      {sheet === 'strength' && (
        <StrengthPlanBuilder fighterProfileId={profile.id} when={long(day)} onClose={() => setSheet(null)} onBack={() => setSheet('add')} onSave={(p) => addItem('strength', p)} />
      )}
      <BottomSheet open={sheet === 'past'} onClose={() => setSheet(null)} title={t('ap_ag_past_title')}>
        <div className="ap-list ap-list--raised">
          <Item icon="ri-weight-line" label={t('mc_dp_kind_strength')} onClick={() => onGoStrength(day)} />
          <Item icon="ri-run-line" label={t('ap_ag_cardio')} hint={t('ap_ag_add_activity')} onClick={() => onGoActivity(day)} />
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === 'options'} onClose={() => setSheet(null)} title={t('ap_ag_options')}>
        <div className="ap-list ap-list--raised">
          <Item icon="ri-file-copy-line" label={t('mc_ag_dup_prev_week')} disabled={busy} onClick={copyPrevWeek} />
          {pending(false).length > 0 && <Item icon="ri-eraser-line" label={t('mc_ag_wipe_day')} onClick={() => { setSheet(null); setWipe({ from: false, kind: null }); }} />}
          {pending(true).length > 0 && <Item icon="ri-delete-bin-line" label={t('mc_ag_wipe_from')} onClick={() => { setSheet(null); setWipe({ from: true, kind: null }); }} />}
        </div>
      </BottomSheet>

      <BottomSheet open={!!wipe} onClose={() => setWipe(null)} title={t('mc_ag_wipe_title')}
        footer={<button type="button" className="rk-cta w-full" disabled={busy} onClick={doWipe}>{t('mc_ag_wipe_confirm')}</button>}>
        {wipe && (
          <div className="space-y-4">
            <p className="ap-sub">{t(wipe.from ? 'mc_ag_wipe_from_desc' : 'mc_ag_wipe_day_desc', { date: long(day) })}</p>
            <div className="ap-chips" role="group" aria-label={t('mc_ag_wipe_what')}>
              {([null, ...KIND_ORDER] as (DayPlanKind | null)[]).filter((k) => !k || pending(wipe.from).some((i) => i.kind === k)).map((k) => (
                <button key={k ?? 'all'} type="button" aria-pressed={wipe.kind === k} onClick={() => setWipe({ ...wipe, kind: k })}>{k ? t(KIND_META[k].labelKey) : t('mc_ag_wipe_all')}</button>
              ))}
            </div>
            <p className="ap-sub">{t('mc_ag_wipe_safe')}</p>
          </div>
        )}
      </BottomSheet>

      {open && (
        <AgendaItemSheet item={open} unit={unit} opening={opening} onClose={() => setOpenId(null)} onRun={() => run(open)}
          onToggleDone={() => { void setCompleted(open.id, !open.completed); setOpenId(null); }}
          onMove={(d) => moveItem(open, d)} onRemove={() => removeItem(open)} />
      )}
      {runner && (
        <RoutineRunner profile={profile} routine={runner.routine} day={runner.day} saving={busy} initialDate={runner.item.plan_date}
          onExit={() => setRunner(null)} onFinish={finishRoutine} />
      )}
      {launcher.overlays}
    </>
  );
}

/** Lo que se pinta bajo cada bloque del día: nunca los minutos. */
function briefOf(i: DayPlanItem, sub: string | undefined, t: (k: string, o?: Record<string, unknown>) => string) {
  if (i.kind !== 'activity') return sub;
  const p = i.payload as ActivityPayload;
  return [p.protocol_name && t(activityKindCfg(p.kind).labelKey), p.distance_km && `${p.distance_km} km`,
    p.rounds && t('mc_av_rounds_short', { n: p.rounds }), p.note].filter(Boolean).join(' · ') || undefined;
}

function DayBody({ title, items, events, done, supps, past, unit, onOpen, onTick, onOptions }: {
  title: string; items: DayPlanItem[]; events: CompEvent[]; done: ReturnType<typeof logLines>; supps: string[]; past: boolean;
  unit: ReturnType<typeof leerUnidad>; onOpen: (i: DayPlanItem) => void; onTick: (i: DayPlanItem) => void; onOptions: () => void;
}) {
  const { t } = useTranslation();
  // Un bloque que la app creó sola al registrar ya sale como apuntado.
  const plan = items.filter((i) => i.source !== 'logged');
  const empty = plan.length === 0 && done.length === 0 && supps.length === 0;
  return (
    <>
      <div className="ap-row-head">
        <h2 className="ap-h2 first-letter:uppercase">{title}</h2>
        <button type="button" className="ap-icon" aria-label={t('ap_ag_options')} onClick={onOptions}><i aria-hidden className="ri-more-fill" /></button>
      </div>
      {events.map((e) => (
        <div key={e.id} className="ap-note mb-3"><i aria-hidden className={e.kind === 'fight' ? 'ri-sword-line' : 'ri-scales-2-line'} /><span><strong>{t(e.kind === 'fight' ? 'mc_cal_kind_fight' : 'mc_cal_kind_weigh')}</strong> · {e.title}</span></div>
      ))}
      {!empty && (
        <div className="ap-list">
          {plan.map((i) => {
            const l = itemLines(i, t, unit);
            const sub = [isOptional(i) && !i.completed && t('ap_ag_optional'), i.completed ? l.done || t('ap_ag_done_short') : briefOf(i, l.sub, t)].filter(Boolean).join(' · ');
            return (
              <div key={i.id} className="ag-item" data-done={i.completed || undefined}>
                <button type="button" className="ag-item-open" onClick={() => onOpen(i)}>
                  <span className="ag-ico"><i aria-hidden className={l.icon} /></span>
                  <span className="ap-item-text"><span>{l.title}</span>{sub && <small>{sub}</small>}</span>
                </button>
                {i.kind !== 'note' && (
                  <button type="button" className="ag-tick" aria-pressed={i.completed} aria-label={`${t(i.completed ? 'mc_sem_mark_undone' : 'mc_sem_mark_done')}: ${l.title}`} onClick={() => onTick(i)}>
                    <i aria-hidden className="ri-check-line" />
                  </button>
                )}
              </div>
            );
          })}
          {done.map((l, n) => (
            <div key={`l${n}`} className="ag-item" data-done>
              <span className="ag-item-open" style={{ cursor: 'default' }}>
                <span className="ag-ico"><i aria-hidden className={l.icon} /></span>
                <span className="ap-item-text"><span>{l.title}</span><small>{t('ap_ag_logged')}</small></span>
              </span>
              <span className="ag-tick" data-static aria-hidden><i className="ri-check-line" /></span>
            </div>
          ))}
          {supps.length > 0 && (
            <div className="ag-item">
              <span className="ag-item-open" style={{ cursor: 'default' }}>
                <span className="ag-ico"><i aria-hidden className="ri-capsule-line" /></span>
                <span className="ap-item-text"><span>{t('mc_dp_kind_supplement')}</span><small>{supps.join(', ')}</small></span>
              </span>
            </div>
          )}
        </div>
      )}
      {empty && (
        <Empty icon="ri-calendar-line" title={t(past ? 'ap_ag_empty_past' : 'ap_ag_empty')} text={t(past ? 'ap_ag_empty_past_text' : 'ap_ag_empty_text')} />
      )}
    </>
  );
}

/** La semana en una línea: cuántos entrenos llevas hechos. */
function WeekFigures({ items }: { items: DayPlanItem[] }) {
  const { t } = useTranslation();
  const done = items.filter((i) => i.completed).length;
  if (items.length === 0) return null;
  return (
    <div className="mb-4">
      <span className="ag-bar"><i style={{ width: `${(done / items.length) * 100}%` }} /></span>
      <p className="ap-sub">{t('ap_ag_done_of', { done, total: items.length })}</p>
    </div>
  );
}

function Month({ day, today, locale, mark, onMonth, onDay }: {
  day: string; today: string; locale: string; mark: (iso: string) => { event?: string; done: boolean; plan: boolean };
  onMonth: (iso: string) => void; onDay: (iso: string) => void;
}) {
  const { t } = useTranslation();
  const first = at(`${day.slice(0, 7)}-01`);
  const blanks = (first.getDay() + 6) % 7;
  const total = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const go = (n: number) => { const d = new Date(first); d.setMonth(d.getMonth() + n); onMonth(isoOf(d)); };
  return (
    <>
      <div className="ag-nav">
        <button type="button" className="ap-icon" aria-label={t('ap_ag_prev_month')} onClick={() => go(-1)}><i aria-hidden className="ri-arrow-left-s-line" /></button>
        <p className="ap-h2 first-letter:uppercase">{first.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}</p>
        <button type="button" className="ap-icon" aria-label={t('ap_ag_next_month')} onClick={() => go(1)}><i aria-hidden className="ri-arrow-right-s-line" /></button>
      </div>
      <div className="ag-month">
        {Array.from({ length: 7 }, (_, i) => <span key={`h${i}`}>{new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: 'narrow' })}</span>)}
        {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: total }, (_, i) => {
          const iso = isoOf(new Date(first.getFullYear(), first.getMonth(), i + 1));
          const m = mark(iso);
          return (
            <button key={iso} type="button" aria-label={at(iso).toLocaleDateString(locale, { dateStyle: 'full' })} aria-current={iso === today ? 'date' : undefined}
              data-active={m.done} data-plan={m.plan} onClick={() => onDay(iso)}>
              {i + 1}{m.event ? <i aria-hidden className={m.event} /> : <i aria-hidden />}
            </button>
          );
        })}
      </div>
      <p className="ag-key"><span><i data-active />{t('ap_ag_key_done')}</span><span><i data-plan />{t('ap_ag_key_plan')}</span></p>
    </>
  );
}
