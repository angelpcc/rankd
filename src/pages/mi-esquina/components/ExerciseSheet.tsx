import '../exercise.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { fmtDecimal } from '@/lib/formatNumber';
import { desdeKg, leerUnidad } from '@/lib/units';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Tabs } from '@/components/app/ui';
import FullSheet from '@/components/base/FullSheet';
import { exLabel, libExerciseOf, type MuscleGroup } from '../lib/exercises';
import { fmtSetValue } from '../lib/dayPlan';
import { keysOf, trackingModeIn, weightModeIn, type MarkRow } from '../lib/marks';
import { computePRs, prText } from '../lib/prs';
import { isDropStep } from '../lib/strength';
import ExerciseMedia from './ExerciseMedia';
import ExerciseTechniqueCard from './ExerciseTechniqueCard';
import SetTable, { type SetLine } from './SetTable';
import StrengthMarks from './StrengthMarks';

type Tab = 'summary' | 'history' | 'how';

interface Props {
  profile: Profile;
  /** El nombre del ejercicio, en cualquiera de los dos idiomas o escrito a mano. */
  name: string;
  /** Su grupo, si no está en la biblioteca. */
  group?: MuscleGroup | null;
  onClose: () => void;
}

/** La ficha de un ejercicio: la animación, qué trabaja, tu progreso, lo que has hecho y cómo se hace. */
export default function ExerciseSheet({ profile, name, group, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'es';
  const lib = libExerciseOf(name);
  const title = lib ? exLabel(lib, lang) : name;
  const main = lib?.group ?? group;
  const [tab, setTab] = useState<Tab>('summary');
  const [rows, setRows] = useState<MarkRow[] | null | 'error'>(null);

  const load = useCallback(async () => {
    setRows(null);
    const { data, error } = await supabase.from('strength_sets').select('*')
      .eq('fighter_profile_id', profile.id).in('exercise', keysOf(name)).order('session_date', { ascending: false }).limit(1000);
    setRows(error && !isMissingTable(error) ? 'error' : ((data || []) as MarkRow[]));
  }, [profile.id, name]);
  useEffect(() => { void load(); }, [load]);

  const mine = (show: (own: MarkRow[]) => React.ReactNode) => {
    if (rows === null) return <ShellLoading />;
    if (rows === 'error') return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
    if (rows.length === 0) return <Empty icon="ri-line-chart-line" title={t('ap_ex_none')} text={t('ap_ex_none_text')} />;
    return show(rows);
  };

  return (
    <FullSheet title={title} onClose={onClose} at={tab} head={(
      <Tabs<Tab> value={tab} onChange={setTab} items={[{ id: 'summary', label: t('ap_ex_tab_summary') }, { id: 'history', label: t('mc_str_tab_history') }, { id: 'how', label: t('ap_ex_tab_how') }]} />
    )}>
      {tab === 'summary' && (
        <>
          <div className="ex-stage"><ExerciseMedia name={name} group={group} label={t('ap_xl_fig', { name: title })} /></div>
          <h2 className="ex-name">{title}</h2>
          {main && <p className="ex-muscle" data-main>{t('ap_ex_main')}: <b>{t(`mc_str_mg_${main}`)}</b></p>}
          {!!lib?.secondary?.length && <p className="ex-muscle">{t('ap_ex_helpers')}: <b>{lib.secondary.map((m) => t(`mc_str_mg_${m}`)).join(', ')}</b></p>}
          {(lib?.equipment || lib?.difficulty) && <p className="ap-sub mt-2">{[lib.equipment && t(`mc_eq_${lib.equipment}`), lib.difficulty && t(`mc_diff_${lib.difficulty}`)].filter(Boolean).join(' · ')}</p>}
          <h2 className="ap-h2 ex-head">{t('ap_ex_progress')}</h2>
          {mine((own) => <StrengthMarks rows={own} unit={leerUnidad(profile.id)} />)}
        </>
      )}
      {tab === 'history' && mine((own) => <History rows={own} profile={profile} />)}
      {tab === 'how' && <ExerciseTechniqueCard name={title} fallback={t('mc_exlib_no_tech_desc')} />}
    </FullSheet>
  );
}

/** Cada vez que lo has hecho, con sus series. Lo último, arriba. */
function History({ rows, profile }: { rows: MarkRow[]; profile: Profile }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const unit = leerUnidad(profile.id), mode = trackingModeIn(rows);
  // Guardado con nombres distintos (es, en, antiguos) sigue siendo un solo ejercicio.
  const prs = useMemo(() => computePRs(rows.map((r) => ({ ...r, exercise: '' }))), [rows]);
  // Mañana y tarde del mismo día son dos entrenos.
  const days = [...new Map(rows.map((r) => [`${r.session_date}|${r.session_slot || ''}`, r] as const))].map(([key, r]) => ({ key, date: r.session_date, slot: r.session_slot })).sort((a, b) => b.date.localeCompare(a.date));
  const kg = (r: MarkRow) => (Number(r.weight_kg) > 0 ? fmtDecimal(desdeKg(Number(r.weight_kg), unit), 2) : '');
  const line = (n: string, r: MarkRow): SetLine => ({ n, weight: kg(r), value: mode === 'reps' ? fmtSetValue({ repsMin: r.reps, repsMax: r.reps_max ?? undefined }, t) : String(r.reps) });

  return (
    <div className="ex-days">
      {days.map(({ key, date: d, slot }, at) => {
        const sets = rows.filter((r) => r.session_date === d && (r.session_slot || null) === (slot || null)).sort((a, b) => a.set_number - b.set_number || (a.drop_step ?? 1) - (b.drop_step ?? 1));
        // Las bajadas de peso van con su serie, sin número propio.
        let n = 0;
        const lines = sets.map((s) => line(isDropStep(s) ? '↓' : String(++n), s));
        const extra = [...new Set(sets.flatMap((s) => [s.machine_label?.trim(), s.notes?.trim()]).filter(Boolean))];
        return (
          <section key={key}>
            <h2 className="ap-h2 first-letter:uppercase">{new Date(`${d}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', ...(d.slice(0, 4) !== String(new Date().getFullYear()) && { year: 'numeric' }) })}{slot && ` · ${t(`mc_str_slot_${slot}`)}`}</h2>
            <SetTable unit={unit} mode={mode} weightMode={weightModeIn(rows)} lines={lines} />
            {extra.map((x) => <p key={x} className="ap-sub">{x}</p>)}
            {days[at - 1]?.date !== d && (prs.get(`${d}|`) || []).map((p) => <p key={p.kind} className="ex-pr"><i aria-hidden className="ri-trophy-line" />{prText(p, t, unit)}</p>)}
          </section>
        );
      })}
    </div>
  );
}
