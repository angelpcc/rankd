import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, Profile } from '@/lib/supabase';
import { SkeletonBox } from '@/components/base/Skeleton';
import { Item } from '@/components/app/ui';
import { type StrengthPayload, type ActivityPayload, activityKindCfg, exerciseLines, KIND_META, strengthTitle } from '../lib/dayPlan';
import { leerUnidad } from '@/lib/units';
import { loadTodayTraining, type PlannedEntry } from '../lib/todayTraining';

// Lo de hoy: la pieza principal de la pantalla y su único botón rojo.
// Su estado sale por este orden:
//   1. pelea a 7 días o menos (solo quien compite)
//   2. entreno planificado para hoy y sin hacer
//   3. 4 días o más sin pesarse
//   4. hoy ya se ha entrenado: confirmación, sin botón rojo
//   5. con plan, pero hoy libre
//   6. sin plan
// "Pendiente" es solo lo planificado en la Agenda y sin completar; la regla
// vive en lib/todayTraining.ts. Si hay varios entrenos, se ven todos a la vez:
// el primero arriba y los demás en una lista debajo.

interface Props {
  profile: Profile;
  mode: 'pro' | 'hobby';
  onStart: () => void;       // abre la agenda del día
  onCreatePlan: () => void;  // abre Agenda › Planificar
  /** Abre el registro rápido. */
  onLog: () => void;
  onLogWeight: () => void;    // abre Peso
  /** Abre Actividad con hoy puesto y, si se le pasa, el tipo ya elegido. */
  onLogToday: (kind?: string) => void;
  /** Abre Fuerza en la pantalla de registro. */
  onGoStrength: () => void;
  /**
   * Sube al registrar o borrar una sesión. Fuerza a releer el día para que lo
   * que se acaba de hacer deje de salir como pendiente sin recargar la página.
   */
  refreshKey?: number;
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Días de diferencia entre `iso` y hoy, ambos a medianoche. Positivo = futuro
// (faltan N días), negativo = pasado (hace N días).
function dayDelta(iso: string): number {
  const a = new Date(iso + 'T00:00:00'); a.setHours(0, 0, 0, 0);
  const b = new Date(); b.setHours(0, 0, 0, 0);
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

interface TrainToday { icon: string; title: string; note: string | null; actKind?: string; strength?: boolean; optional?: boolean }
interface FightRow { event_date: string; title: string; kind: string }

export default function TodayCard({ profile, mode, onStart, onCreatePlan, onLog, onLogWeight, onLogToday, onGoStrength, refreshKey = 0 }: Props) {
  const { t, i18n } = useTranslation();
  // Kilos o libras: es preferencia de ESTE dispositivo, no un dato guardado.
  // En la base solo hay kilos; aqui solo se decide como se leen.
  const unidad = leerUnidad(profile.id);
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [loading, setLoading] = useState(true);
  // Dos listas, no una: ver la nota de cabecera. Resolver la actividad no puede
  // hacer que ascienda un bloque de fuerza al mismo hueco.
  const [pendStr, setPendStr] = useState<TrainToday[]>([]);
  const [pendAct, setPendAct] = useState<TrainToday[]>([]);
  // Lo opcional de hoy. Va DEBAJO de la tarjeta, en discreto: no cambia el
  // estado, no lleva botón rojo y no cuenta como "te falta".
  const [opc, setOpc] = useState<TrainToday[]>([]);
  // Lo que se ha entrenado hoy DE VERDAD (de las tablas de sesiones, no de la
  // Agenda). Nunca pinta "pendiente": solo el estado de confirmación.
  const [doneLabel, setDoneLabel] = useState<string | null>(null);
  const [hasPlan, setHasPlan] = useState(false);
  // Algo apuntado en la Agenda de aquí en adelante: entonces hoy es día libre,
  // no "sin plan".
  const [hasWeekPlan, setHasWeekPlan] = useState(false);
  const [daysSinceWeight, setDaysSinceWeight] = useState<number | null>(null);
  const [nextFight, setNextFight] = useState<FightRow | null>(null);
  const [nextWeighIn, setNextWeighIn] = useState<FightRow | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const isPro = mode === 'pro';
      const [today, { data: plan }, { data: wRows }, fightRes, ahead] = await Promise.all([
        // La regla de "qué está pendiente" es compartida y vive en un solo
        // sitio: aquí no se vuelve a decidir, se pinta lo que devuelve.
        loadTodayTraining(profile.id, ['strength', 'activity']),
        supabase.from('objective_plans').select('id')
          .eq('fighter_profile_id', profile.id).eq('status', 'active').limit(1).maybeSingle(),
        supabase.from('weight_entries').select('entry_date')
          .eq('fighter_profile_id', profile.id).order('entry_date', { ascending: false }).limit(1),
        isPro
          ? supabase.from('planned_events').select('event_date, title, kind')
              .eq('fighter_profile_id', profile.id).in('kind', ['fight', 'weigh_in'])
              .gte('event_date', todayISO()).order('event_date', { ascending: true })
          : Promise.resolve({ data: null, error: null } as { data: FightRow[] | null; error: null }),
        supabase.from('day_plan_items').select('id', { count: 'exact', head: true })
          .eq('fighter_profile_id', profile.id).in('kind', ['strength', 'activity']).gt('plan_date', todayISO()),
      ]);
      if (!alive) return;

      const describe = (b: PlannedEntry): TrainToday => {
        if (b.kind === 'strength') {
          const p = b.payload as StrengthPayload;
          const exLine = exerciseLines(p.exercises, t, unidad).join(' · ');
          return {
            icon: KIND_META.strength.icon,
            title: strengthTitle(p, t),
            note: exLine || p.note || null,
            strength: true,
          };
        }
        const p = b.payload as ActivityPayload;
        const cfg = activityKindCfg(p.kind);
        return {
          icon: cfg.icon,
          title: p.protocol_name || t(cfg.labelKey),
          note: p.note || null,
          actKind: p.kind,
        };
      };
      setPendStr(today.pendingStrength.map(describe));
      setPendAct(today.pendingActivity.map(describe));
      setOpc(today.optional.map((b) => {
        const d = describe(b);
        const min = b.kind === 'activity' ? (b.payload as ActivityPayload).duration_min : null;
        return { ...d, note: min ? `${min} min` : null };
      }));
      // "Pierna", "Pierna + Correr": lo entrenado hoy, para confirmarlo.
      const doneBits = [
        ...today.trainedGroups.map((g) => t(`mc_str_mg_${g}`, { defaultValue: g })),
        ...today.trainedKinds.map((k) => t(activityKindCfg(k).labelKey)),
      ].filter(Boolean);
      setDoneLabel(doneBits.length > 0 ? doneBits.join(' + ') : (today.trainedToday ? t('mc_dp_kind_strength') : null));

      setHasPlan(!!plan);
      setHasWeekPlan((ahead.count ?? 0) > 0);

      const lastW = (wRows || [])[0] as { entry_date: string } | undefined;
      setDaysSinceWeight(lastW ? -dayDelta(lastW.entry_date) : null);

      const fr = (fightRes.data || []) as FightRow[];
      setNextFight(fr.find((r) => r.kind === 'fight') || null);
      setNextWeighIn(fr.find((r) => r.kind === 'weigh_in') || null);

      setLoading(false);
    })();
    return () => { alive = false; };
  }, [profile.id, mode, t, refreshKey, unidad]);

  if (loading) {
    return (
      <div className="td" role="status" aria-busy="true">
        <SkeletonBox width={90} height={14} />
        <SkeletonBox width="65%" height={36} style={{ marginTop: 10 }} />
        <SkeletonBox width="100%" height={48} radius={10} style={{ marginTop: 18 }} />
      </div>
    );
  }

  const card = (c: {
    label: string; title: string; text?: string | null; photo?: string;
    go?: { label: string; onClick: () => void; quiet?: boolean };
  }, rest: TrainToday[] = []) => (
    <div>
      <section className={`td ${c.photo ? 'td--photo' : ''}`}>
        {c.photo && <img className="td-photo" src={c.photo} alt="" />}
        <p className="td-label">{c.label}</p>
        <h2 className="td-title">{c.title}</h2>
        {c.text && <p className="td-text">{c.text}</p>}
        {c.go && <button type="button" onClick={c.go.onClick} className={`td-go ${c.go.quiet ? 'rk-nav-btn' : 'rk-cta'}`}>{c.go.label}</button>}
      </section>
      {rest.length > 0 && (
        <div className="ap-list td-more">
          {rest.map((x, n) => (
            <Item key={n} icon={x.icon} label={x.title} hint={x.optional ? t('ap_optional') : x.note}
              onClick={() => (x.strength ? onGoStrength() : onLogToday(x.actKind))} />
          ))}
        </div>
      )}
    </div>
  );

  // Lo opcional ("si te apetece") va siempre al final de la lista, marcado.
  const optional = opc.slice(0, 3).map((x) => ({ ...x, optional: true }));
  const fightDays = nextFight ? dayDelta(nextFight.event_date) : null;

  if (mode === 'pro' && nextFight && fightDays != null && fightDays >= 0 && fightDays <= 7) {
    return card({
      photo: '/images/silueta.webp',
      label: fightDays === 0 ? t('mc_hoy_fight_today') : t('mc_hoy_fight_in', { n: fightDays }),
      title: nextFight.title,
      text: nextWeighIn
        ? t('mc_hoy_fight_weighin', { date: new Date(nextWeighIn.event_date + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long' }) })
        : t('mc_hoy_fight_desc'),
      go: { label: t('mc_hoy_fight_cta'), onClick: onStart },
    }, [...pendStr, ...pendAct, ...optional]);
  }

  const pending = [...pendStr, ...pendAct];
  if (pending.length > 0) {
    const [first, ...rest] = pending;
    return card({
      photo: first.strength ? '/images/barra-1200.webp' : '/images/correr.webp',
      label: t('ap_today_do'),
      title: first.title,
      text: first.note,
      go: { label: t('ap_today_start'), onClick: () => (first.strength ? onGoStrength() : onLogToday(first.actKind)) },
    }, [...rest, ...optional]);
  }

  // Pesarse es una acción y "ya entrenaste" solo información: por eso va antes.
  if (daysSinceWeight != null && daysSinceWeight >= 4) {
    return card({
      label: t('mc_hoy_eyebrow'),
      title: t('mc_hoy_weight_title'),
      text: t('ap_today_weight', { count: daysSinceWeight ?? 0 }),
      go: { label: t('mc_hoy_weight_cta'), onClick: onLogWeight },
    }, optional);
  }

  if (doneLabel) {
    return card({
      label: t('mc_hoy_done_chip'),
      title: doneLabel,
      text: t('ap_today_done'),
      go: { label: t('mc_hoy_done_cta'), onClick: onStart, quiet: true },
    }, optional);
  }

  if (hasPlan || hasWeekPlan) {
    return card({
      label: t('mc_hoy_eyebrow'),
      title: t('ap_today_free'),
      text: t('mc_hoy_rest_desc'),
      go: { label: t('mc_hoy_rest_cta'), onClick: onLog, quiet: true },
    }, optional);
  }

  return card({
    label: t('mc_hoy_eyebrow'),
    title: t('ap_today_noplan'),
    text: t('ap_today_noplan_desc'),
    go: { label: t('ap_today_plan'), onClick: onCreatePlan },
  }, optional);
}
