import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { Backdrop } from '@/components/app/Tiles';
import { Stepper } from '@/components/app/ui';
import ObjetivoDiarioCard from './ObjetivoDiarioCard';
import { cargarObjetivoDiario, type DailyTarget } from '../lib/objetivoDiario';
import { isoOf } from '../lib/dayPlan';
import { leerAgua, sumarAgua } from '../lib/quickLog';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  refreshKey: number;
}

const WATER_GOAL = 2500;

/** Lo comido y bebido hoy frente a tu objetivo. Arriba del diario. */
export default function DayIntake({ profile, showToast, refreshKey }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [goal, setGoal] = useState<DailyTarget | null>(null);
  const [sum, setSum] = useState({ kcal: 0, protein: 0, carbs: 0, fat: 0, noMacros: 0 });
  const [goalOpen, setGoalOpen] = useState(false);

  const loadGoal = useCallback(() => { cargarObjetivoDiario(profile.id).then(setGoal).catch(() => { /* sin objetivo: solo lo comido */ }); }, [profile.id]);
  useEffect(() => { loadGoal(); }, [loadGoal]);

  useEffect(() => {
    let alive = true;
    supabase.from('meal_entries').select('calories, protein_g, carbs_g, fat_g').eq('fighter_profile_id', profile.id).eq('entry_date', isoOf(new Date()))
      .then(({ data }) => {
        if (!alive) return;
        setSum((data || []).reduce((a, r) => ({
          kcal: a.kcal + (r.calories || 0), protein: a.protein + (r.protein_g || 0), carbs: a.carbs + (r.carbs_g || 0), fat: a.fat + (r.fat_g || 0),
          noMacros: a.noMacros + (r.calories == null ? 1 : 0),
        }), { kcal: 0, protein: 0, carbs: 0, fat: 0, noMacros: 0 }));
      });
    return () => { alive = false; };
  }, [profile.id, refreshKey]);

  const n = (v: number) => Math.round(v).toLocaleString(locale);
  const macro = (label: string, v: number, of?: number) => (
    <div>
      <p><strong>{n(v)}</strong>{of ? ` / ${n(of)} g` : ' g'}</p>
      <span className="nu-bar"><i style={{ width: `${of ? Math.min(100, (v / of) * 100) : 0}%` }} /></span>
      <small>{label}</small>
    </div>
  );

  return (
    <>
      <button type="button" className="nu-day ti-on" onClick={() => setGoalOpen(true)} disabled={!goal}>
        <span className="nu-day-top">
          <span><strong>{n(sum.kcal)}</strong> {goal ? t('ap_kcal_of', { n: n(goal.kcal) }) : 'kcal'}</span>
          {goal && <small>{t('ap_goal')}<i aria-hidden className="ri-arrow-right-s-line" /></small>}
        </span>
        <span className="nu-bar nu-bar--big"><i style={{ width: `${goal ? Math.min(100, (sum.kcal / goal.kcal) * 100) : 0}%` }} /></span>
        <span className="nu-macros">
          {macro(t('ap_protein'), sum.protein, goal?.protein)}
          {macro(t('ap_carbs'), sum.carbs, goal?.carbs)}
          {macro(t('ap_fat'), sum.fat, goal?.fat)}
        </span>
        <Backdrop image="plato" />
      </button>
      {sum.noMacros > 0 && <p className="ap-sub">{t('ap_no_macros', { count: sum.noMacros })}</p>}
      <Water profile={profile} showToast={showToast} />

      <BottomSheet open={goalOpen} onClose={() => setGoalOpen(false)} title={t('ap_goal')}>
        {goal && <ObjetivoDiarioCard profileId={profile.id} target={goal} showToast={showToast} onChanged={loadGoal} />}
      </BottomSheet>
    </>
  );
}

function Water({ profile, showToast }: Pick<Props, 'profile' | 'showToast'>) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [ml, setMl] = useState<number | null>(null);
  const [goal, setGoal] = useState(WATER_GOAL);
  const [draft, setDraft] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const lock = useRef(false);

  const load = useCallback(async () => {
    try {
      const [water, { data }] = await Promise.all([
        leerAgua(profile.id),
        supabase.from('nutrition_goals').select('daily_water_goal_ml').eq('fighter_profile_id', profile.id).maybeSingle(),
      ]);
      setMl(water);
      setGoal(data?.daily_water_goal_ml || WATER_GOAL);
    } catch { setFailed(true); }
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  // Sin la tabla o sin conexión no se enseña un cero que no es verdad.
  if (failed) return null;

  // Un toque cada vez: dos seguidos leerían el mismo total y se perdería uno.
  const drink = async (amount: number) => {
    if (lock.current || ml == null) return;
    lock.current = true;
    const before = ml;
    setMl(Math.max(0, before + amount));
    const total = await sumarAgua(profile.id, amount).catch(() => null);
    lock.current = false;
    setMl(total ?? before);
    if (total == null) showToast(t('error_save'), 'error');
  };

  const saveGoal = async () => {
    if (!draft) return;
    const next = Math.round(draft * 1000);
    // Solo se toca la meta de agua: la fila también guarda la de peso.
    const { data, error } = await supabase.from('nutrition_goals').update({ daily_water_goal_ml: next, updated_at: new Date().toISOString() })
      .eq('fighter_profile_id', profile.id).select('daily_water_goal_ml');
    const bad = error || (data?.length ? null : (await supabase.from('nutrition_goals').insert({ fighter_profile_id: profile.id, daily_water_goal_ml: next })).error);
    if (bad) { showToast(t('error_save'), 'error'); return; }
    setGoal(next);
    setDraft(null);
  };

  const litres = (v: number) => (v / 1000).toLocaleString(locale, { maximumFractionDigits: 2 });
  return (
    <div className="nu-water">
      <button type="button" onClick={() => setDraft(goal / 1000)} aria-label={t('ap_water_goal')}>
        <small>{t('mc_ql_water')}</small>
        <span><strong>{ml == null ? '…' : litres(ml)}</strong> / {litres(goal)} L</span>
        <span className="nu-bar"><i style={{ width: `${Math.min(100, ((ml || 0) / goal) * 100)}%` }} /></span>
      </button>
      <button type="button" className="rk-nav-btn" disabled={ml == null} onClick={() => drink(250)}>+250 ml</button>
      <button type="button" className="rk-nav-btn" disabled={ml == null} onClick={() => drink(500)}>+500 ml</button>

      <BottomSheet open={draft !== null} onClose={() => setDraft(null)} title={t('mc_ql_water')}
        footer={<button type="button" className="rk-cta w-full" onClick={saveGoal}>{t('mc_save')}</button>}>
        <Stepper label={t('ap_water_goal')} unit="L" value={draft ?? 0} step={0.25} min={0.5} max={8} onChange={setDraft} />
        <button type="button" className="rk-nav-btn w-full mt-6" disabled={!ml} onClick={() => drink(-250)}>{t('ap_water_undo')}</button>
      </BottomSheet>
    </div>
  );
}
