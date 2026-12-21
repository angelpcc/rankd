import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingColumn } from '@/lib/dbState';
import BottomSheet from '@/components/base/BottomSheet';
import { Item } from '@/components/app/ui';
import { fmtDecimal } from '@/lib/formatNumber';
import { cargarDatosObjetivo, objetivoDe, type DailyTarget, type DatosObjetivo } from '../lib/objetivoDiario';
import { activityKindCfg, todayISO } from '../lib/dayPlan';
import { reconcileDayTicks } from '../lib/planTicks';
import { PANTRY_GROUPS, RECIPE_BY_ID, recipeHow, recipeName, type MealSlot } from '../lib/recipes';
import {
  addPantryItem, deletePantryItem, itemForTag, loadPantryItems, looseItems, setPantryAvailable, tagsFromItems, type PantryItem,
} from '../lib/pantryItems';
import {
  clearPlan, defaultParams, generatePlan, loadPlan, loadTrainingContext, mealKey, mealWarnings, rescaleDay, savePlan, shoppingTags, updateActivePlan, WHEN_CHOICES,
  type MealPlan, type PlannedDay, type PlannerParams, type TrainingWhen,
} from '../lib/mealPlanner';
import MealPlanSetup from './MealPlanSetup';
import PhysicalProfileForm from './PhysicalProfileForm';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Avisa a Nutrición de que hay una comida nueva en el diario de hoy. */
  onMealLogged?: () => void;
}

const SLOT: Record<MealSlot, { icon: string; key: string }> = {
  desayuno: { icon: 'ri-sun-line', key: 'mc_mp_slot_breakfast' },
  comida: { icon: 'ri-restaurant-line', key: 'mc_mp_slot_lunch' },
  cena: { icon: 'ri-moon-line', key: 'mc_mp_slot_dinner' },
  snack: { icon: 'ri-cake-3-line', key: 'mc_mp_slot_snack' },
};

/** Mientras cargan los datos del objetivo. */
const NO_DATA: DatosObjetivo = { physical: null, currentWeight: null, targetWeight: null, weighIn: null, realDays: null, manualKcal: null };

/**
 * El plan de comidas: se responden cuatro preguntas y sale un menú por días,
 * cuadrado con tu objetivo y con lo que entrenas. Cada día es una lista; el
 * plato se abre para ver cómo se hace y, al comerlo, pasa al diario.
 */
export default function MealPlanner({ profile, showToast, onMealLogged }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const locale = lang.startsWith('en') ? 'en-GB' : 'es-ES';

  const [data, setData] = useState<DatosObjetivo | null>(null);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState<PlannerParams>(defaultParams);
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [localOnly, setLocalOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dayN, setDayN] = useState<number | null>(null);
  const [meal, setMeal] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'ask' | 'shop' | 'options' | 'when' | 'body' | null>(null);
  const [items, setItems] = useState<PantryItem[]>([]);

  useEffect(() => {
    let alive = true;
    cargarDatosObjetivo(profile.id).then((d) => { if (alive) setData(d); }).catch(() => { if (alive) setData(NO_DATA); });
    return () => { alive = false; };
  }, [profile.id, reload]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [saved, pantry] = await Promise.all([loadPlan(profile.id), loadPantryItems(profile.id)]);
      if (!alive) return;
      setItems(pantry.items);
      if (saved) { setPlan(saved.plan); setParams(saved.plan.params); setLocalOnly(saved.storedLocally); }
      setLoading(false);
    })().catch(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [profile.id]);

  const target: DailyTarget = useMemo(() => objetivoDe(data ?? NO_DATA, params.goalDirection), [data, params.goalDirection]);

  /** Monta el plan. Antes mira en la Agenda qué entrenas esos días. */
  const build = useCallback(async (p: PlannerParams) => {
    setBusy(true);
    const startDate = todayISO();
    // "Elígelo tú": ni lo de casa ni tus productos cuentan; luego está la lista de la compra.
    const auto = p.shop === 'auto';
    const merged: PlannerParams = {
      ...p, startDate, seed: Math.floor(Math.random() * 1e9),
      pantry: auto ? [] : [...new Set([...p.pantry, ...tagsFromItems(items)])],
      onlyPantry: auto ? false : p.onlyPantry,
      customFoods: auto ? [] : looseItems(items).map((i) => i.name),
    };
    const next = generatePlan(objetivoDe(data ?? NO_DATA, merged.goalDirection), merged, {
      startDate, training: await loadTrainingContext(profile.id, startDate, merged.days),
      defaultWhen: merged.trainingWhen && merged.trainingWhen !== 'varies' ? merged.trainingWhen : null, overrides: {},
    });
    const res = await savePlan(profile.id, next);
    setPlan(next); setParams(merged); setLocalOnly(res.storedLocally);
    setDayN(null); setSheet(null); setBusy(false);
    showToast(t(res.ok ? 'ap_np_ready' : 'error_save'), res.ok ? 'success' : 'error');
  }, [data, profile.id, showToast, t, items]);

  const discard = async () => {
    if (!window.confirm(t('ap_np_discard_ask'))) return;
    await clearPlan(profile.id);
    setPlan(null); setSheet(null);
  };

  const update = async (next: MealPlan) => { setPlan(next); await updateActivePlan(profile.id, next); };

  /**
   * "Me lo he comido": lo tacha del plan y lo apunta en el diario con sus
   * números. Deshacerlo quita las dos cosas.
   */
  const eat = async (d: PlannedDay, i: number) => {
    if (!plan || busy) return;
    const m = d.meals[i];
    const r = RECIPE_BY_ID.get(m.recipeId);
    if (!r) return;
    const key = mealKey(d.day, i);
    const was = plan.done.includes(key);
    const date = d.date <= todayISO() ? d.date : todayISO();
    const base = { fighter_profile_id: profile.id, entry_date: date, meal_type: m.slot, description: recipeName(r, lang) };
    setBusy(true);
    let error: { message: string } | null = null;
    if (was) {
      const found = await supabase.from('meal_entries').select('id').match(base).order('created_at', { ascending: false }).limit(1);
      const id = found.data?.[0]?.id;
      error = found.error || (id ? (await supabase.from('meal_entries').delete().eq('id', id)).error : null);
    } else {
      const res = await supabase.from('meal_entries').insert({ ...base, calories: m.kcal, protein_g: m.protein, carbs_g: m.carbs, fat_g: m.fat });
      error = res.error && isMissingColumn(res.error) ? (await supabase.from('meal_entries').insert(base)).error : res.error;
    }
    setBusy(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    await update({ ...plan, done: was ? plan.done.filter((k) => k !== key) : [...plan.done, key] });
    setMeal(null);
    void reconcileDayTicks(profile.id, date);
    onMealLogged?.();
    showToast(t(was ? 'ap_np_undone' : 'ap_np_logged'));
  };

  const addItem = async (name: string) => {
    const res = await addPantryItem(profile.id, name, items);
    if (res.duplicate) { showToast(t('mc_mp_food_duplicate'), 'error'); return; }
    if (res.item) setItems((l) => [...l, res.item as PantryItem]);
  };
  const toggleItem = async (item: PantryItem) => {
    setItems((l) => l.map((i) => (i.id === item.id ? { ...i, available: !item.available } : i)));
    await setPantryAvailable(profile.id, item, !item.available);
  };
  const removeItem = async (item: PantryItem) => {
    setItems((l) => l.filter((i) => i.id !== item.id));
    await deletePantryItem(profile.id, item);
  };

  if (loading || !data) return <div className="ap-empty" role="status">{t('mc_state_loading')}</div>;

  const setup = sheet === 'ask' && (
    <MealPlanSetup params={params} hasGoal={data.targetWeight != null} busy={busy} items={items}
      onAddItem={addItem} onToggleItem={toggleItem} onRemoveItem={removeItem} onClose={() => setSheet(null)} onSubmit={build} />
  );
  const bodyNote = !target.personalised && !target.manual && (
    <div className="ap-note mt-3">
      <i aria-hidden className="ri-error-warning-line" />
      <span className="flex-1">{t('ap_np_need_body')}</span>
      <button type="button" className="ap-more" onClick={() => setSheet('body')}>{t('ap_np_complete')}</button>
    </div>
  );
  const body = (
    <PhysicalProfileForm open={sheet === 'body'} onClose={() => setSheet(null)} profileId={profile.id} showToast={showToast} onSaved={() => setReload((k) => k + 1)} />
  );

  if (!plan) {
    return (
      <>
        <div className="np-intro">
          <div className="np-plate" aria-hidden>
            <span><i className="ri-restaurant-2-line" /></span>
            <i className="ri-sun-line" /><i className="ri-restaurant-line" /><i className="ri-moon-clear-line" />
          </div>
          <h3>{t('ap_np_empty')}</h3>
          <ul>
            <li><i aria-hidden className="ri-scales-3-line" />{t('ap_np_why_1')}</li>
            <li><i aria-hidden className="ri-timer-line" />{t('ap_np_why_2')}</li>
            <li><i aria-hidden className="ri-shopping-basket-2-line" />{t('ap_np_why_3')}</li>
          </ul>
          <button type="button" className="rk-cta w-full" onClick={() => setSheet('ask')}>{t('mc_mp_generate')}</button>
        </div>
        {bodyNote}{setup}{body}
      </>
    );
  }

  const today = todayISO();
  const day = plan.days.find((d) => d.day === dayN) ?? plan.days.find((d) => d.date === today) ?? plan.days[0];
  const over = plan.days[plan.days.length - 1].date < today;
  const dateOf = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, o);
  const done = day.meals.filter((_, i) => plan.done.includes(mealKey(day.day, i))).length;
  const trains = [day.strength ? t('mc_dp_kind_strength') : null, ...day.activities.map((k) => t(activityKindCfg(k).labelKey))].filter(Boolean).join(' + ');

  return (
    <>
      {over && (
        <div className="ap-empty mb-4">
          <h3>{t('ap_np_over')}</h3>
          <button type="button" className="rk-cta w-full" disabled={busy} onClick={() => build(params)}>{t(busy ? 'mc_mp_building' : 'ap_np_again')}</button>
        </div>
      )}

      <div className="ap-week" style={{ gridTemplateColumns: `repeat(${plan.days.length}, minmax(0, 1fr))` }}>
        {plan.days.map((d) => (
          <button key={d.day} type="button" aria-pressed={d.day === day.day} aria-label={dateOf(d.date, { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => setDayN(d.day)}>
            <span>{dateOf(d.date, { weekday: 'short' }).replace('.', '')}</span><strong>{Number(d.date.slice(8))}</strong>
          </button>
        ))}
      </div>

      <div className="ap-row-head" style={{ marginTop: 20 }}>
        <h2 className="ap-h2 first-letter:uppercase">{day.date === today ? t('mc_today') : dateOf(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        <span className="ap-sub">{t('ap_np_done_n', { n: done, total: day.meals.length })}</span>
      </div>
      <p className="ap-sub" style={{ margin: '-6px 0 12px' }}>{t('ap_np_day_sum', { kcal: day.kcal.toLocaleString(locale), protein: Math.round(day.protein) })}</p>

      <div className="ap-list">
        {day.meals.map((m, i) => {
          const r = RECIPE_BY_ID.get(m.recipeId);
          if (!r) return null;
          const on = plan.done.includes(mealKey(day.day, i));
          return (
            <div key={i} className="ap-item nu-plan" data-on={on || undefined}>
              <i aria-hidden className={SLOT[m.slot].icon} />
              <button type="button" className="ap-item-text" onClick={() => setMeal(i)}>
                <span>{recipeName(r, lang)}</span>
                <small>{[t(SLOT[m.slot].key), m.time, `${m.kcal} kcal`].join(' · ')}</small>
              </button>
              <button type="button" className="ap-icon" aria-pressed={on} aria-label={t(on ? 'ap_np_undo' : 'ap_np_ate')} disabled={busy} onClick={() => eat(day, i)}>
                <i aria-hidden className={on ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'} />
              </button>
            </div>
          );
        })}
      </div>

      <div className="ap-list">
        {trains && <Item icon="ri-calendar-check-line" label={trains} hint={t('ap_np_trains')} value={day.when ? t(`mc_mp_when_${day.when}`) : t('ap_np_when')} onClick={() => setSheet('when')} />}
        <Item icon="ri-shopping-basket-2-line" label={t('ap_np_shop')} onClick={() => setSheet('shop')} />
        <Item icon="ri-equalizer-line" label={t('ap_np_change')} onClick={() => setSheet('options')} />
      </div>
      {bodyNote}
      <p className="ap-sub mt-4">{t('ap_np_disclaimer')}{localOnly && ` ${t('ap_np_local')}`}</p>

      {meal !== null && <MealSheet day={day} index={meal} plan={plan} items={items} busy={busy} onClose={() => setMeal(null)} onEat={() => eat(day, meal)} />}
      <ShoppingSheet open={sheet === 'shop'} plan={plan} items={items} onClose={() => setSheet(null)} showToast={showToast} />

      <BottomSheet open={sheet === 'options'} onClose={() => setSheet(null)} title={t('ap_np_change')}>
        <div className="ap-list ap-list--raised">
          <Item icon="ri-shuffle-line" label={t('mc_mp_another')} hint={t('ap_np_another_hint')} disabled={busy} onClick={() => build(params)} />
          <Item icon="ri-question-line" label={t('ap_np_answers')} onClick={() => setSheet('ask')} />
          <Item icon="ri-delete-bin-line" label={t('mc_mp_discard')} onClick={discard} />
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === 'when'} onClose={() => setSheet(null)} title={t('ap_np_when_q')}>
        <p className="ap-sub mb-4">{t('ap_np_when_text')}</p>
        <div className="ap-picks">
          {[...WHEN_CHOICES.filter((c) => c.id !== 'varies'), { id: null, labelKey: 'mc_mp_when_none' }].map((c) => (
            <button key={c.labelKey} type="button" aria-pressed={day.when === c.id}
              onClick={() => { void update(rescaleDay(plan, day.day, c.id as TrainingWhen | null)); setSheet(null); }}>{t(c.labelKey)}</button>
          ))}
        </div>
      </BottomSheet>
      {setup}{body}
    </>
  );
}

/** Un plato: sus números, cómo se hace y apuntarlo. */
function MealSheet({ day, index, plan, items, busy, onClose, onEat }: {
  day: PlannedDay; index: number; plan: MealPlan; items: PantryItem[]; busy: boolean; onClose: () => void; onEat: () => void;
}) {
  const { t, i18n } = useTranslation();
  const m = day.meals[index];
  const r = RECIPE_BY_ID.get(m.recipeId);
  if (!r) return null;
  const on = plan.done.includes(mealKey(day.day, index));
  const warn = mealWarnings(r, plan.params);
  const yours = r.pantry.map((tag) => itemForTag(items, tag)).filter((x): x is PantryItem => !!x).map((x) => x.name);
  const figs: [number, string][] = [[m.kcal, 'kcal'], [m.protein, t('ap_protein')], [m.carbs, t('ap_carbs')], [m.fat, t('ap_fat')]];
  return (
    <BottomSheet open onClose={onClose} title={recipeName(r, i18n.language)}
      footer={<button type="button" className={`${on ? 'rk-nav-btn' : 'rk-cta'} w-full`} disabled={busy} onClick={onEat}>{t(on ? 'ap_np_undo' : 'ap_np_ate')}</button>}>
      <div className="space-y-4">
        <p className="ap-sub">
          {[t(SLOT[m.slot].key), m.time, t('mc_mp_minutes', { n: r.minutes }), m.servings !== 1 && t('mc_mp_servings', { n: fmtDecimal(m.servings, 2) }),
            m.training && t(m.training === 'pre' ? 'ap_np_pre' : 'ap_np_post')].filter(Boolean).join(' · ')}
        </p>
        <div className="ap-figs ap-figs--raised">
          {figs.map(([v, label], i) => <div key={label} className="ap-fig"><strong>{Math.round(v)}{i > 0 && <small>g</small>}</strong><span>{label}</span></div>)}
        </div>
        {(warn.overTime || warn.offPantry) && (
          <p className="ap-note ap-note--raised"><i aria-hidden className="ri-error-warning-line" />{t(warn.overTime && warn.offPantry ? 'mc_mp_warn_both' : warn.overTime ? 'mc_mp_warn_time' : 'mc_mp_warn_pantry')}</p>
        )}
        <div>
          <p className="ap-legend">{t('ap_np_how')}</p>
          <p className="ap-read">{recipeHow(r, i18n.language)}</p>
        </div>
        {yours.length > 0 && <p className="ap-sub">{t('mc_mp_uses_yours', { list: yours.slice(0, 3).join(', ') })}</p>}
      </div>
    </BottomSheet>
  );
}

/** Todo lo que pide el plan, por pasillos. Lo que ya tienes va marcado. */
function ShoppingSheet({ open, plan, items, onClose, showToast }: {
  open: boolean; plan: MealPlan; items: PantryItem[]; onClose: () => void; showToast: Props['showToast'];
}) {
  const { t } = useTranslation();
  const tags = useMemo(() => new Set(shoppingTags(plan)), [plan]);
  const extras = useMemo(() => looseItems(items), [items]);
  const groups = PANTRY_GROUPS.map((g) => ({
    ...g,
    rows: g.items.filter((x) => tags.has(x)).map((tag) => {
      const mine = itemForTag(items, tag);
      return { tag, name: mine?.name ?? t(`mc_mp_ing_${tag}`), have: !!mine || plan.params.pantry.includes(tag) };
    }),
  })).filter((g) => g.rows.length);
  const missing = groups.flatMap((g) => g.rows).filter((x) => !x.have).map((x) => x.name);

  const copy = async () => {
    try { await navigator.clipboard.writeText(missing.map((x) => `- ${x}`).join('\n')); showToast(t('ap_np_copied')); } catch { showToast(t('ap_np_copy_fail'), 'error'); }
  };
  return (
    <BottomSheet open={open} onClose={onClose} title={t('ap_np_shop')}
      footer={missing.length > 0 && <button type="button" className="rk-nav-btn w-full" onClick={copy}><i aria-hidden className="ri-file-copy-line" />{t('ap_np_copy')}</button>}>
      <div className="space-y-5">
        {groups.map((g) => (
          <div key={g.id}>
            <p className="ap-legend">{t(g.labelKey)}</p>
            <ul className="nu-shop">{g.rows.map((x) => <li key={x.tag} data-have={x.have || undefined}>{x.name}{x.have && <small>{t('ap_np_have')}</small>}</li>)}</ul>
          </div>
        ))}
        {extras.length > 0 && <p className="ap-sub">{t('ap_np_extras', { list: extras.map((e) => e.name).join(', ') })}</p>}
      </div>
    </BottomSheet>
  );
}
