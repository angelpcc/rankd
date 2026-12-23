import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Profile } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { Empty, SwitchRow } from '@/components/app/ui';
import {
  MUSCLE_GROUPS, availableEquipment, availablePatterns, exLabel, filterExercises, focusesForGroup,
  type Equipment, type LibExercise, type MovementPattern, type MuscleGroup,
} from '../lib/exercises';
import { ExerciseDot, GroupStill } from './ExerciseMedia';
import ExerciseSheet from './ExerciseSheet';

const ALL = { equipment: 'all', pattern: 'all', focus: 'all', unilateralOnly: false, fighterOnly: false, query: '' } as const;

const PAGE = 20;

interface Props {
  profile: Profile;
  /** En una cuenta de competición, los ejercicios de peleador salen los primeros. */
  isPro?: boolean;
}

/** Biblioteca de ejercicios: primero los grupos; dentro, una lista corta; cada ficha, con su figura. */
export default function ExerciseLibrary({ profile, isPro = false }: Props) {
  const { t, i18n } = useTranslation();
  const lang: 'es' | 'en' = i18n.language === 'en' ? 'en' : 'es';
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<MuscleGroup | 'all'>('all');
  const [focus, setFocus] = useState('all');
  const [equipment, setEquipment] = useState<Equipment | 'all'>('all');
  const [pattern, setPattern] = useState<MovementPattern | 'all'>('all');
  const [unilateralOnly, setUnilateralOnly] = useState(false);
  const [fighterOnly, setFighterOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [filters, setFilters] = useState(false);
  const [open, setOpen] = useState<LibExercise | null>(null);

  const list = useMemo(() => filterExercises({ group, equipment, pattern, focus, unilateralOnly, fighterOnly, query: q })
    .sort((a, b) => (isPro ? Number(!!b.fighter) - Number(!!a.fighter) : 0) || exLabel(a, lang).localeCompare(exLabel(b, lang), lang)),
  [q, group, equipment, pattern, focus, unilateralOnly, fighterOnly, lang, isPro]);

  const zones = focusesForGroup(group);
  const active = [focus !== 'all', equipment !== 'all', pattern !== 'all', unilateralOnly, fighterOnly].filter(Boolean).length;
  // Un grupo se abre desde su primer ejercicio; al volver, los grupos siguen donde estaban.
  const back = useRef(0);
  const pickGroup = (g: MuscleGroup | 'all') => { if (group === 'all') back.current = window.scrollY; setGroup(g); setFocus('all'); setLimit(PAGE); };
  useLayoutEffect(() => { window.scrollTo(0, group === 'all' ? back.current : 0); }, [group]);
  const clear = () => { pickGroup('all'); setEquipment('all'); setPattern('all'); setUnilateralOnly(false); setFighterOnly(false); setQ(''); };
  const about = (e: LibExercise) => [t(`mc_str_mg_${e.group}`), e.equipment && t(`mc_eq_${e.equipment}`)].filter(Boolean).join(' · ');
  // Dentro de un grupo ya se sabe el músculo: solo el material.
  const brief = (e: LibExercise) => (group === 'all' ? about(e) : e.equipment ? t(`mc_eq_${e.equipment}`) : '');
  const counts = useMemo(() => Object.fromEntries(MUSCLE_GROUPS.map((g) => [g, filterExercises({ ...ALL, group: g }).length])) as Record<MuscleGroup, number>, []);
  const cover = group === 'all' && !q.trim() && active === 0;

  const options = <T extends string>(label: string, all: readonly T[], value: T | 'all', set: (v: T | 'all') => void, key: (v: T) => string) => (
    <div>
      <p className="ap-legend">{label}</p>
      <div className="ap-chips">
        <button type="button" aria-pressed={value === 'all'} onClick={() => set('all')}>{t('mc_exlib_all')}</button>
        {all.map((x) => <button key={x} type="button" aria-pressed={value === x} onClick={() => set(x)}>{t(key(x))}</button>)}
      </div>
    </div>
  );

  return (
    <>
      <div className="flex gap-2 mb-3">
        <input type="search" className="ap-input" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder={t('mc_exlib_search_ph')} aria-label={t('mc_exlib_search_ph')} />
        <button type="button" className="rk-nav-btn" style={{ flex: 'none' }} onClick={() => setFilters(true)}>{t('ap_filters')}{active > 0 && ` (${active})`}</button>
      </div>
      {cover && (
        <div className="xl-groups">
          {MUSCLE_GROUPS.map((g) => (
            <button key={g} type="button" className="xl-group" onClick={() => pickGroup(g)}>
              <span className="xl-fig" aria-hidden><GroupStill group={g} /></span>
              <strong>{t(`mc_str_mg_${g}`)}</strong><small>{t('ap_xl_n', { count: counts[g] })}</small>
            </button>
          ))}
        </div>
      )}
      {!cover && group !== 'all' && (
        <div className="xl-head">
          <button type="button" className="ap-icon" aria-label={t('mc_exlib_all')} onClick={() => pickGroup('all')}><i aria-hidden className="ri-arrow-left-line" /></button>
          <h2 className="ap-h2">{t(`mc_str_mg_${group}`)}</h2>
          <span className="ap-sub">{list.length}</span>
        </div>
      )}

      {cover ? null : list.length === 0 ? <Empty icon="ri-search-line" title={t('mc_exlib_none')} action={t('mc_exlib_clear')} onAction={clear} /> : (
        <>
          <div className="ap-list">
            {list.slice(0, limit).map((e) => (
              <button key={`${e.es}|${e.en}`} type="button" className="xl-row" onClick={() => setOpen(e)}>
                <ExerciseDot name={e.es} />
                <span className="ap-item-text"><span>{exLabel(e, lang)}</span>{brief(e) && <small>{brief(e)}</small>}</span>
                <i aria-hidden className="ri-arrow-right-s-line" />
              </button>
            ))}
          </div>
          {list.length > limit && <button type="button" className="rk-nav-btn w-full mt-4" onClick={() => setLimit((n) => n + PAGE)}>{t('ap_more_items')}</button>}
        </>
      )}

      {open && <ExerciseSheet profile={profile} name={open.es} onClose={() => setOpen(null)} />}

      <BottomSheet open={filters} onClose={() => setFilters(false)} title={t('ap_filters')}
        footer={<button type="button" className="rk-cta w-full" onClick={() => setFilters(false)}>{t('ap_see_results', { count: list.length })}</button>}>
        <div className="space-y-5">
          <div className="ap-list ap-list--raised"><SwitchRow label={t('mc_exlib_fighter_title')} hint={t('ap_str_no_machines')} on={fighterOnly} onChange={setFighterOnly} /></div>
          {group !== 'all' && zones.length > 1 && options(t('mc_exlib_f_focus'), zones, focus, setFocus, (x) => `mc_focus_${x}`)}
          {options<Equipment>(t('mc_exlib_f_equipment'), availableEquipment(), equipment, setEquipment, (x) => `mc_eq_${x}`)}
          <details className="ap-fold">
            <summary>{t('mc_exlib_f_pattern')}</summary>
            {options<MovementPattern>('', availablePatterns(), pattern, setPattern, (x) => `mc_pat_${x}`)}
            <div className="ap-chips mt-2"><button type="button" aria-pressed={unilateralOnly} onClick={() => setUnilateralOnly(!unilateralOnly)}>{t('mc_exlib_f_unilateral')}</button></div>
          </details>
        </div>
      </BottomSheet>
    </>
  );
}
