import '../fuerza.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingTable, writeDroppingMissingColumns } from '@/lib/dbState';
import { leerUnidad } from '@/lib/units';
import { addDays, isoOf, mondayOf } from '@/lib/week';
import { ShellLoading } from '@/components/app/AppShell';
import { BlockHead, Empty, Item } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import { MUSCLE_GROUPS, muscleGroupOf, weightModeOf, trackingModeOf, type MuscleGroup, type WeightMode, type TrackingMode } from '../lib/exercises';
import type { ExerciseSpec, StrengthPayload } from '../lib/dayPlan';
import { reconcileDayTicks } from '../lib/planTicks';
import { loadTodayTraining } from '../lib/todayTraining';
import { clearDraft } from '../lib/strengthDraft';
import { computePRs, prKey } from '../lib/prs';
import { groupSeries } from '../lib/strength';
import MuscleMap, { type MapGroup, type TrainState } from './MuscleMap';
import StrengthSessionForm, { type BuiltSession, type EditSession, type SessionSlot } from './StrengthSessionForm';
import StrengthSessionSheet from './StrengthSessionSheet';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** 'register' para apuntar un entreno; 'history' para ver los hechos. */
  view: 'register' | 'history';
  onPlan?: () => void;
  /** Día con el que abrir, si viene de un bloque de la Agenda de otro día. */
  initialDate?: string;
  /** Se llama cuando la Agenda ya se ha sincronizado con lo registrado. */
  onLogged?: () => void;
}

interface StrengthSet {
  id: string; exercise: string; exercise_label: string; session_date: string; set_number: number;
  reps: number; reps_max: number | null; weight_kg: number; muscle_group: string | null;
  session_slot: SessionSlot | null; weight_mode: string | null; tracking_mode: string | null; notes: string | null;
  /** Máquina o polea concreta (migración 0047). */
  machine_label: string | null;
  /** Escalón de una serie descendente: null = normal, 1 = la serie, 2+ = bajadas. */
  drop_step: number | null;
  created_at: string;
}

type GroupKey = MuscleGroup | 'other';
const ORDER: GroupKey[] = [...MUSCLE_GROUPS, 'other'];
const MAP_GROUPS: MapGroup[] = ['chest', 'shoulders', 'biceps', 'triceps', 'back', 'core', 'legs'];
const SLOT_ORDER: (SessionSlot | null)[] = ['morning', 'afternoon', 'evening', null];
const PAGE = 20;
const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const searchNorm = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Un entreno = un día y, si hubo varios ese día, su franja. */
interface Session { key: string; date: string; slot: SessionSlot | null; rows: StrengthSet[]; groups: GroupKey[]; exercises: string[]; volume: number }

/** Registrar fuerza y ver lo registrado. Se guarda una fila por serie. */
export default function StrengthLog({ profile, showToast, view, onPlan, onLogged, initialDate }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const unit = leerUnidad(profile.id);

  const [rows, setRows] = useState<StrengthSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  // El formulario: con qué abre. `n` lo remonta limpio cada vez.
  const [form, setForm] = useState<{ n: number; open: boolean; groups?: MuscleGroup[]; exercises?: ExerciseSpec[]; edit?: EditSession; repeat?: EditSession }>({ n: 0, open: false });
  const [editCtx, setEditCtx] = useState<{ date: string; slot: SessionSlot | null } | null>(null);
  // Lo que tocaba hoy según la Agenda y sigue sin hacer.
  const [planned, setPlanned] = useState<{ groups: MuscleGroup[]; exercises: ExerciseSpec[] }>({ groups: [], exercises: [] });
  // Filtros del historial.
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<GroupKey | 'all'>('all');
  const [days, setDays] = useState<number | null>(null);
  const [filters, setFilters] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const openForm = (x: Omit<typeof form, 'n' | 'open'> = {}) => { setEditCtx(null); setForm((f) => ({ ...x, n: f.n + 1, open: true })); };
  const closeForm = () => { setEditCtx(null); setForm((f) => ({ ...f, open: false })); };

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('strength_sets').select('*')
      .eq('fighter_profile_id', profile.id).order('session_date', { ascending: false }).limit(2000);
    if (isMissingTable(error)) setUnavailable(true);
    setRows((data || []) as StrengthSet[]);
    setLoading(false);
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (view !== 'register') return;
    let alive = true;
    void loadTodayTraining(profile.id, ['strength']).then(({ pendingStrength }) => {
      if (!alive) return;
      const payloads = pendingStrength.map((b) => b.payload as StrengthPayload);
      const seen = new Set<string>();
      setPlanned({
        groups: [...new Set(payloads.flatMap((p) => p.groups || []))].filter((g): g is MuscleGroup => MUSCLE_GROUPS.includes(g as MuscleGroup)),
        exercises: payloads.flatMap((p) => (Array.isArray(p.exercises) ? p.exercises : [])).filter((e) => {
          const k = normalize(String(e?.name || ''));
          return k && !seen.has(k) && !!seen.add(k);
        }),
      });
    });
    return () => { alive = false; };
  }, [profile.id, rows, view]);

  const groupOfRow = useCallback((r: StrengthSet): GroupKey => (r.muscle_group && ORDER.includes(r.muscle_group as GroupKey)
    ? (r.muscle_group as GroupKey) : (muscleGroupOf(r.exercise_label) || 'other')), []);

  const ownExercises = useMemo(() => {
    const m = new Map<string, { label: string; group: GroupKey }>();
    rows.forEach((r) => { if (!m.has(r.exercise)) m.set(r.exercise, { label: r.exercise_label, group: groupOfRow(r) }); });
    return [...m.values()];
  }, [rows, groupOfRow]);

  const sessions = useMemo<Session[]>(() => {
    const m = new Map<string, StrengthSet[]>();
    rows.forEach((r) => { const k = `${r.session_date}|${r.session_slot || ''}`; m.set(k, [...(m.get(k) || []), r]); });
    return [...m].map(([key, list]): Session => {
      const gs = new Set(list.map(groupOfRow));
      return {
        key, date: list[0].session_date, slot: list[0].session_slot || null, rows: list,
        groups: ORDER.filter((g) => gs.has(g)), exercises: [...new Set(list.map((r) => r.exercise))],
        // Los kilos solo tienen sentido en series de repeticiones con peso.
        volume: Math.round(list.reduce((a, r) => ((r.tracking_mode && r.tracking_mode !== 'reps') || r.weight_mode === 'bodyweight' ? a : a + Number(r.weight_kg) * r.reps), 0)),
      };
    }).sort((a, b) => b.date.localeCompare(a.date) || SLOT_ORDER.indexOf(b.slot) - SLOT_ORDER.indexOf(a.slot));
  }, [rows, groupOfRow]);

  // Una marca lo es frente a todo el histórico, no frente a lo filtrado.
  const prs = useMemo(() => computePRs(rows), [rows]);

  const found = useMemo(() => {
    const q = searchNorm(query);
    const since = days === null ? '' : isoOf(addDays(new Date(), -days));
    return sessions.filter((s) => s.date >= since && (group === 'all' || s.groups.includes(group))
      && (!q || s.rows.some((r) => searchNorm(r.exercise_label).includes(q))));
  }, [sessions, query, group, days]);

  const slotsByDate = useMemo(() => {
    const out: Record<string, SessionSlot[]> = {};
    rows.forEach((r) => { if (r.session_slot && !out[r.session_date]?.includes(r.session_slot)) (out[r.session_date] ||= []).push(r.session_slot); });
    return out;
  }, [rows]);

  // Qué músculos se han trabajado hoy y esta semana, para el dibujo.
  const status = useMemo(() => {
    const today = isoOf(new Date());
    const monday = isoOf(mondayOf(new Date()));
    const st = Object.fromEntries(MAP_GROUPS.map((g) => [g, 'none'])) as Record<MapGroup, TrainState>;
    rows.forEach((r) => {
      const g = groupOfRow(r) as MapGroup;
      if (!(g in st)) return;
      if (r.session_date === today) st[g] = 'today';
      else if (r.session_date >= monday && st[g] === 'none') st[g] = 'week';
    });
    return st;
  }, [rows, groupOfRow]);

  const ago = (d: string) => {
    const n = Math.round((new Date(`${isoOf(new Date())}T12:00:00`).getTime() - new Date(`${d}T12:00:00`).getTime()) / 86400000);
    return n <= 0 ? t('mc_str_today') : n === 1 ? t('mc_str_yesterday') : t('ap_str_days_ago', { n });
  };

  // Para que la sesión de fuerza aparezca también en la Agenda del día.
  const logToAgenda = async (sessionDate: string, exerciseLabels: string[]) => {
    await supabase.from('training_sessions').insert({
      fighter_profile_id: profile.id, session_date: sessionDate, session_type: 'fuerza',
      duration_min: null, intensity: 3, notes: exerciseLabels.join(', ').slice(0, 280),
    });
  };

  /** Sesión guardada → lo que entiende el formulario. Sin grupo conocido, "full_body". */
  const buildSessionFrom = (date: string, slot: SessionSlot | null): EditSession | null => {
    const slotRows = rows.filter((r) => r.session_date === date && (r.session_slot ?? null) === slot);
    if (slotRows.length === 0) return null;
    const mgOf = (r: StrengthSet): MuscleGroup =>
      (r.muscle_group && (MUSCLE_GROUPS as string[]).includes(r.muscle_group)
        ? (r.muscle_group as MuscleGroup)
        : (muscleGroupOf(r.exercise_label) || 'full_body'));
    const byGroup = new Map<MuscleGroup, Map<string, StrengthSet[]>>();
    slotRows.forEach((r) => {
      const g = mgOf(r);
      if (!byGroup.has(g)) byGroup.set(g, new Map());
      const byEx = byGroup.get(g)!;
      byEx.set(r.exercise, [...(byEx.get(r.exercise) || []), r]);
    });
    const blocks = MUSCLE_GROUPS.filter((g) => byGroup.has(g)).map((g) => ({
      group: g,
      exercises: [...byGroup.get(g)!.values()].map((sets) => {
        const sorted = [...sets].sort((a, b) => a.set_number - b.set_number);
        const txt = (r: StrengthSet) => ({
          reps: r.reps_max && r.reps_max > r.reps ? `${r.reps}-${r.reps_max}` : String(r.reps),
          weight: Number(r.weight_kg) > 0 ? String(Number(r.weight_kg)) : '',
        });
        return {
          label: sorted[0].exercise_label,
          note: sorted.map((r) => (r.notes || '').trim()).find((n) => n !== '') || undefined,
          machine: sorted.map((r) => (r.machine_label || '').trim()).find((m) => m !== '') || undefined,
          // Agrupado por serie: las bajadas vuelven al formulario como bajadas.
          sets: groupSeries(sorted).map((se) => ({
            ...txt(se.main),
            drops: se.drops.length ? se.drops.map(txt) : undefined,
          })),
        };
      }),
    }));
    return { date, slot, blocks };
  };

  const edit = (s: Session) => {
    const built = buildSessionFrom(s.date, s.slot);
    if (!built) return;
    setOpenKey(null);
    setForm((f) => ({ n: f.n + 1, open: true, edit: built }));
    setEditCtx({ date: s.date, slot: s.slot });
  };
  const repeat = (s: Session) => {
    const built = buildSessionFrom(s.date, s.slot);
    setOpenKey(null);
    if (built) openForm({ repeat: { ...built, date: isoOf(new Date()), slot: null } });
  };

  const saveSession = async (session: BuiltSession) => {
    // reps_max = null cuando la serie es "8" (fijo); = 10 cuando es "8-10".
    // Solo se envía si la fila NEW lo trae; la degradación por si la
    // migración 0026 aún no está aplicada vive más abajo.
    // Una serie descendente NO son varias series: es una sola con bajadas de
    // peso encadenadas. Se sigue guardando una fila por escalón (así el volumen
    // levantado sale solo y no hay que tocar el modelo), pero todos los
    // escalones comparten `set_number` y se numeran con `drop_step` 1, 2, 3…
    // Sin la migración 0047 el fallback de abajo los guarda como series
    // sueltas: el dato sigue siendo correcto, solo se pierde la agrupación.
    const base = session.blocks.flatMap((b) =>
      b.exercises.flatMap((e) => e.sets.flatMap((s, i) => {
        const common = {
          fighter_profile_id: profile.id,
          exercise: normalize(e.label),
          exercise_label: e.label.trim(),
          session_date: session.date,
          set_number: i + 1,
          muscle_group: b.group,
          session_slot: session.slot,
          weight_mode: e.weightMode ?? 'total',
          tracking_mode: e.trackingMode ?? 'reps',
          machine_label: e.machine ?? null,
        };
        const hasDrops = !!s.drops && s.drops.length > 0;
        const rows = [{
          ...common,
          reps: s.reps,
          reps_max: s.repsMax ?? null,
          weight_kg: s.weight,
          drop_step: hasDrops ? 1 : null,
          // La nota va solo en la 1ª serie: es del ejercicio, no de cada serie.
          // `notes` viene de la migración 0014, así que existe siempre que
          // exista la tabla (no necesita el fallback de isMissingColumn).
          notes: i === 0 ? (e.note ?? null) : null,
        }];
        (s.drops || []).forEach((d, di) => rows.push({
          ...common,
          reps: d.reps,
          reps_max: d.repsMax ?? null,
          weight_kg: d.weight,
          drop_step: di + 2,
          notes: null,
        }));
        return rows;
      })),
    );
    if (base.length === 0) return;

    /**
     * Inserta quitando SOLO las columnas que esta base no tenga.
     *
     * Antes un único reintento tiraba TODAS las opcionales: bastaba con que
     * faltara una (p. ej. session_slot de la 0033) para guardar filas peladas
     * y perder grupo muscular, rango de repeticiones y modos de peso que la
     * base sí admitía. Ahora se quita exactamente la que falta y se reintenta.
     */
    const insertDegrading = () => writeDroppingMissingColumns(
      base,
      (rows) => supabase.from('strength_sets').insert(rows).select(),
      ['fighter_profile_id', 'exercise', 'exercise_label', 'session_date', 'set_number', 'reps', 'weight_kg'],
    ).then(({ result }) => result);

    // ── Edición: se reemplazan las filas de la sesión original ──
    // Se borran las de editCtx (día+franja de partida) y se insertan las nuevas
    // en session.date/slot (que el usuario puede haber cambiado en el form).
    if (editCtx) {
      const oldIds = rows
        .filter((r) => r.session_date === editCtx.date && (r.session_slot ?? null) === editCtx.slot)
        .map((r) => r.id);
      setSaving(true);
      const del = await supabase.from('strength_sets').delete().in('id', oldIds);
      if (del.error) { setSaving(false); showToast(t('error_save'), 'error'); return; }
      const ins = await insertDegrading();
      setSaving(false);
      if (ins.error || !ins.data) { showToast(t('error_save'), 'error'); load(); return; }
      const inserted = (ins.data as StrengthSet[]).map((r) => ({ ...r, reps_max: r.reps_max ?? null, muscle_group: r.muscle_group ?? null, session_slot: r.session_slot ?? null, weight_mode: r.weight_mode ?? null, tracking_mode: r.tracking_mode ?? null }));
      setRows((prev) => [...inserted, ...prev.filter((r) => !oldIds.includes(r.id))]);
      closeForm();
      showToast(t('mc_str_session_updated'));
      void reconcileDayTicks(profile.id, editCtx.date)
        .then(() => (session.date !== editCtx.date ? reconcileDayTicks(profile.id, session.date) : null))
        .then(() => onLogged?.());
      return;
    }

    // ── Detección de récord personal antes de insertar ──
    // Se compara cada peso nuevo con el máximo histórico del mismo ejercicio.
    // Solo se marca PR si el histórico ya existía (evita "PR" en la 1ª sesión).
    const bestByExercise = new Map<string, number>();
    rows.forEach((r) => {
      const cur = bestByExercise.get(r.exercise) ?? 0;
      if (Number(r.weight_kg) > cur) bestByExercise.set(r.exercise, Number(r.weight_kg));
    });
    // Solo cuenta PR en modo reps con peso: en tiempo/distancia/peso corporal
    // no hay "más peso que la última vez".
    const record = base.find((s) => {
      if (s.tracking_mode !== 'reps' || s.weight_mode === 'bodyweight') return false;
      const prev = bestByExercise.get(s.exercise);
      return prev !== undefined && prev > 0 && s.weight_kg > prev + 0.2; // por debajo es redondeo de libras, no una marca
    });

    setSaving(true);
    const { data, error } = await insertDegrading();
    setSaving(false);
    if (error || !data) { showToast(t('error_save'), 'error'); return; }

    const inserted = (data as StrengthSet[]).map((r) => ({ ...r, reps_max: r.reps_max ?? null, muscle_group: r.muscle_group ?? null, session_slot: r.session_slot ?? null, weight_mode: r.weight_mode ?? null, tracking_mode: r.tracking_mode ?? null }));
    setRows((prev) => [...inserted, ...prev]);
    // La sesión está en la BD: solo ahora se tira el borrador local.
    clearDraft(profile.id);
    closeForm();

    const groupNames = session.blocks.map((b) => t(`mc_str_mg_${b.group}`)).join(' + ');
    const exCount = session.blocks.reduce((a, b) => a + b.exercises.length, 0);
    showToast(record ? t('ap_str_pr', { what: record.exercise_label }) : t('mc_str_session_saved', { groups: groupNames, n: exCount }));
    void logToAgenda(session.date, session.blocks.flatMap((b) => b.exercises.map((e) => e.label)));
    // Tick automático del plan del día: marca los bloques de fuerza que
    // comparten grupo muscular con lo que se acaba de registrar (Tarea 3), y
    // da de alta el bloque si el entreno no estaba planificado.
    //
    // El aviso a las tarjetas de "hoy toca" va DESPUÉS de que esto termine: si
    // se avisara antes, volverían a leer la Agenda sin el tick puesto y
    // seguirían enseñando como pendiente lo que se acaba de hacer.
    void reconcileDayTicks(profile.id, session.date).then(() => onLogged?.());

  };

  const remove = async (s: Session) => {
    if (!window.confirm(t('mc_str_delete_confirm'))) return;
    const ids = s.rows.map((r) => r.id);
    setOpenKey(null);
    setRows((prev) => prev.filter((r) => !ids.includes(r.id)));
    const { error } = await supabase.from('strength_sets').delete().in('id', ids);
    if (error) { showToast(t('error_save'), 'error'); void load(); return; }
    // El día vuelve a estar pendiente en la Agenda.
    void reconcileDayTicks(profile.id, s.date).then(() => onLogged?.());
  };

  if (loading) return <ShellLoading />;
  if (unavailable) return <Empty icon="ri-weight-line" title={t('mc_coming_soon_title')} text={t('mc_coming_soon_desc')} />;

  const names = (gs: GroupKey[]) => gs.map((g) => t(`mc_str_mg_${g}`)).join(' + ');
  const opened = sessions.find((s) => s.key === openKey);
  const last = sessions[0];

  const layers = (
    <>
      <StrengthSessionForm key={form.n} open={form.open} onClose={closeForm} saving={saving} onSave={saveSession}
        ownExercises={ownExercises} fighterProfileId={profile.id} showToast={showToast} slotsByDate={slotsByDate}
        initialGroups={form.groups} initialExercises={form.exercises} initialDate={initialDate} initialSession={form.edit} duplicateFrom={form.repeat} />
      {opened && (
        <StrengthSessionSheet unit={unit} onClose={() => setOpenKey(null)} onRepeat={() => repeat(opened)} onEdit={() => edit(opened)} onDelete={() => remove(opened)}
          title={names(opened.groups)}
          sub={[new Date(`${opened.date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }), opened.slot && t(`mc_str_slot_${opened.slot}`), opened.volume > 0 && t('ap_str_volume', { kg: opened.volume.toLocaleString(locale) })].filter(Boolean).join(' · ')}
          exercises={opened.exercises.map((ex) => {
            const sets = opened.rows.filter((r) => r.exercise === ex).sort((a, b) => a.set_number - b.set_number);
            return {
              exercise: ex, label: sets[0].exercise_label, sets, prs: prs.get(prKey(opened.date, ex)) || [],
              wm: (sets.find((x) => x.weight_mode)?.weight_mode as WeightMode) || weightModeOf(sets[0].exercise_label),
              tm: (sets.find((x) => x.tracking_mode)?.tracking_mode as TrackingMode) || trackingModeOf(sets[0].exercise_label),
            };
          })} />
      )}
    </>
  );

  if (view === 'register') {
    const plan = planned.groups.length > 0;
    return (
      <>
        {plan && <div className="ap-note mb-3"><i aria-hidden className="ri-calendar-event-line" style={{ color: 'var(--text)' }} /><span>{t('ap_str_due')} <strong style={{ color: 'var(--text)' }}>{names(planned.groups)}</strong></span></div>}
        <button type="button" className="rk-cta w-full" onClick={() => openForm(plan ? planned : {})}>{t(plan ? 'ap_str_do_plan' : 'ap_str_log')}</button>
        <MuscleMap status={status} onSelect={(g) => openForm({ groups: [g] })} />
        <div className="ap-list">
          {last && <Item icon="ri-history-line" label={names(last.groups)} hint={`${t('mc_lp_last')}: ${ago(last.date)}`} onClick={() => setOpenKey(last.key)} />}
          {onPlan && <Item icon="ri-calendar-event-line" label={t('ap_str_plan')} hint={t('ap_str_plan_hint')} onClick={onPlan} />}
        </div>
        {layers}
      </>
    );
  }

  if (sessions.length === 0) {
    return (
      <>
        <Empty icon="ri-weight-line" title={t('mc_str_empty')} text={t('mc_str_empty_desc')} action={t('ap_str_log')} onAction={() => openForm()} />
        {layers}
      </>
    );
  }

  const active = Number(group !== 'all') + Number(days !== null);
  const shown = found.slice(0, limit);
  const month = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const clear = () => { setQuery(''); setGroup('all'); setDays(null); };

  return (
    <>
      <div className="flex gap-2">
        <input type="search" className="ap-input" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} placeholder={t('mc_exlib_search_ph')} aria-label={t('mc_str_h_search_ph')} />
        <button type="button" className="rk-nav-btn" style={{ flex: 'none' }} onClick={() => setFilters(true)}>{t('ap_filters')}{active > 0 && ` (${active})`}</button>
      </div>

      {found.length === 0 && <div className="mt-4"><Empty icon="ri-search-line" title={t('mc_str_h_none')} action={t('mc_exlib_clear')} onAction={clear} /></div>}
      {[...new Set(shown.map((s) => month(s.date)))].map((m) => (
        <section key={m}>
          <BlockHead title={<span className="inline-block first-letter:uppercase">{m}</span>} />
          <div className="ap-list">
            {shown.filter((s) => month(s.date) === m).map((s) => (
              <button key={s.key} type="button" className="ap-item" onClick={() => setOpenKey(s.key)}>
                <span className="ap-day-date" style={{ padding: 0 }}><span>{new Date(`${s.date}T12:00:00`).toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')}</span><strong>{Number(s.date.slice(8))}</strong></span>
                <span className="ap-item-text">
                  <span>{names(s.groups)}</span>
                  <small>{[s.slot && t(`mc_str_slot_${s.slot}`), t('mc_str_ex_count', { count: s.exercises.length }), s.volume > 0 && `${s.volume.toLocaleString(locale)} kg`].filter(Boolean).join(' · ')}</small>
                </span>
                {s.exercises.some((ex) => prs.get(prKey(s.date, ex))?.length) && <i className="ri-trophy-line" role="img" aria-label={t('mc_pr_badge')} style={{ fontSize: 18, color: 'var(--gold)' }} />}
                <i aria-hidden className="ri-arrow-right-s-line" />
              </button>
            ))}
          </div>
        </section>
      ))}
      {found.length > limit && <button type="button" className="rk-nav-btn w-full mt-4" onClick={() => setLimit((n) => n + PAGE)}>{t('ap_more_items')}</button>}

      <BottomSheet open={filters} onClose={() => setFilters(false)} title={t('ap_filters')}
        footer={<button type="button" className="rk-cta w-full" onClick={() => setFilters(false)}>{t('ap_see_results', { count: found.length })}</button>}>
        <p className="ap-legend">{t('mc_exlib_f_group')}</p>
        <div className="ap-chips mb-5">
          <button type="button" aria-pressed={group === 'all'} onClick={() => setGroup('all')}>{t('mc_exlib_all')}</button>
          {ORDER.filter((g) => sessions.some((s) => s.groups.includes(g))).map((g) => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>{t(`mc_str_mg_${g}`)}</button>)}
        </div>
        <p className="ap-legend">{t('mc_sp_period_label')}</p>
        <div className="ap-chips">
          {([[null, 'mc_sp_period_all'], [30, 'mc_str_h_30d'], [90, 'mc_str_h_90d']] as const).map(([d, k]) => <button key={k} type="button" aria-pressed={days === d} onClick={() => setDays(d)}>{t(k)}</button>)}
        </div>
      </BottomSheet>
      {layers}
    </>
  );
}
