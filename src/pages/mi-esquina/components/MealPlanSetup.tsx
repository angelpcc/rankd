import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import { SwitchRow } from '@/components/app/ui';
import { PANTRY_GROUPS, type Pantry } from '../lib/recipes';
import { type PantryItem } from '../lib/pantryItems';
import { restrictionsTooTight, WHEN_CHOICES, type GoalDirection, type PlannerParams } from '../lib/mealPlanner';

interface Props {
  params: PlannerParams;
  /** Ya hay un peso objetivo guardado: hacia dónde va se deduce y no se pregunta. */
  hasGoal: boolean;
  busy: boolean;
  items: PantryItem[];
  onAddItem: (name: string) => void;
  onToggleItem: (item: PantryItem) => void;
  onRemoveItem: (item: PantryItem) => void;
  onClose: () => void;
  onSubmit: (p: PlannerParams) => void;
}

const MEALS: (3 | 4 | 5)[] = [3, 4, 5];
const TIMES = [15, 20, 30, 45];
const DAYS = [3, 5, 7];
const AVOID = ['mc_mp_restr_lactose', 'mc_mp_restr_gluten', 'mc_mp_restr_pork', 'mc_mp_restr_fish', 'mc_mp_restr_nuts'];
const GOALS: { id: GoalDirection; labelKey: string }[] = [
  { id: 'bajar', labelKey: 'mc_mp_goal_down' }, { id: 'mantener', labelKey: 'mc_mp_goal_keep' }, { id: 'subir', labelKey: 'mc_mp_goal_up' },
];

const split = (s?: string) => (s || '').split(',').map((x) => x.trim()).filter(Boolean);

/** Las preguntas del plan, de una en una. Las tres primeras no se dan por supuestas. */
export default function MealPlanSetup({ params, hasGoal, busy, items, onAddItem, onToggleItem, onRemoveItem, onClose, onSubmit }: Props) {
  const { t } = useTranslation();
  const [p, setP] = useState<PlannerParams>(() => ({ ...params, shop: params.shop ?? (params.pantry.length > 0 ? 'mine' : undefined) }));
  const steps = ['meals', 'avoid', 'when', ...(hasGoal ? [] : ['goal']), 'cook', 'shop'];
  const [i, setI] = useState(0);
  const [food, setFood] = useState('');
  const step = steps[i];
  const put = (v: Partial<PlannerParams>) => setP((s) => ({ ...s, ...v }));
  /** Elegir una opción ya contesta: se pasa a la siguiente sin otro toque. */
  const pick = (v: Partial<PlannerParams>) => { put(v); setI((n) => n + 1); };

  // Lo que no come: las opciones de siempre por un lado y lo escrito a mano por otro.
  const words = split(p.restrictions);
  const isOn = (w: string) => words.some((x) => x.toLowerCase() === w.toLowerCase());
  const toggleWord = (w: string) => put({ restrictions: (isOn(w) ? words.filter((x) => x.toLowerCase() !== w.toLowerCase()) : [...words, w]).join(', ') });
  const known = AVOID.map((k) => t(k).toLowerCase());
  const [other, setOther] = useState(() => words.filter((w) => !known.includes(w.toLowerCase())).join(', '));
  const typeOther = (text: string) => {
    setOther(text);
    put({ restrictions: [...words.filter((w) => known.includes(w.toLowerCase())), ...split(text)].join(', ') });
  };
  const nothing = p.restrictions === '' && !p.vegetarian;

  const togglePantry = (tag: Pantry) => put({ pantry: p.pantry.includes(tag) ? p.pantry.filter((x) => x !== tag) : [...p.pantry, tag] });
  const addFood = () => { const v = food.trim(); if (v) { onAddItem(v); setFood(''); } };

  const answered: Record<string, boolean> = {
    meals: !!p.mealsPerDay, avoid: p.restrictions !== undefined || p.vegetarian, when: !!p.trainingWhen, goal: !!p.goalDirection, cook: true, shop: !!p.shop,
  };
  const last = i === steps.length - 1;
  const titles: Record<string, string> = { meals: 'ap_np_q_meals', avoid: 'ap_np_q_avoid', when: 'ap_np_q_when', goal: 'ap_np_q_goal', cook: 'ap_np_q_cook', shop: 'ap_np_q_shop' };
  const have = p.pantry.length + items.filter((x) => x.available).length;

  return (
    <BottomSheet open onClose={onClose} onBack={i > 0 ? () => setI(i - 1) : undefined} title={t(titles[step])}
      footer={(
        <button type="button" className="rk-cta w-full" disabled={busy || !answered[step]}
          onClick={() => { if (!last) setI(i + 1); else onSubmit({ ...p, restrictions: p.restrictions ?? '' }); }}>
          {t(busy ? 'mc_mp_building' : last ? 'mc_mp_generate' : 'ap_next')}
        </button>
      )}>
      <p className="ap-sub mb-4">{t('ap_step_n', { n: i + 1, total: steps.length })}</p>

      {step === 'meals' && (
        <div className="ap-picks">{MEALS.map((n) => <button key={n} type="button" aria-pressed={p.mealsPerDay === n} onClick={() => pick({ mealsPerDay: n })}>{t('mc_mp_meals_n', { n })}</button>)}</div>
      )}

      {step === 'avoid' && (
        <div className="space-y-4">
          <div className="ap-chips">
            <button type="button" aria-pressed={nothing} onClick={() => { setOther(''); put({ restrictions: '', vegetarian: false }); }}>{t('ap_np_avoid_none')}</button>
            <button type="button" aria-pressed={p.vegetarian} onClick={() => put({ vegetarian: !p.vegetarian, restrictions: p.restrictions ?? '' })}>{t('mc_mp_vegetarian')}</button>
            {AVOID.map((k) => <button key={k} type="button" aria-pressed={isOn(t(k))} onClick={() => toggleWord(t(k))}>{t(k)}</button>)}
          </div>
          <label className="ap-field"><span>{t('ap_np_avoid_other')}</span>
            <input className="ap-input" value={other} maxLength={150} placeholder={t('ap_np_avoid_ph')} onChange={(e) => typeOther(e.target.value)} />
          </label>
          <p className="ap-sub">{t(restrictionsTooTight(p) ? 'mc_mp_restr_too_tight' : 'ap_np_avoid_note')}</p>
        </div>
      )}

      {step === 'when' && (
        <div className="ap-picks">{WHEN_CHOICES.map((c) => <button key={c.id} type="button" aria-pressed={p.trainingWhen === c.id} onClick={() => pick({ trainingWhen: c.id })}>{t(c.labelKey)}</button>)}</div>
      )}

      {step === 'goal' && (
        <div className="ap-picks">{GOALS.map((c) => <button key={c.id} type="button" aria-pressed={p.goalDirection === c.id} onClick={() => pick({ goalDirection: c.id })}>{t(c.labelKey)}</button>)}</div>
      )}

      {step === 'cook' && (
        <div className="space-y-5">
          <div>
            <p className="ap-legend">{t('ap_np_time')}</p>
            <div className="ap-chips ap-chips--fit ap-chips--in">{TIMES.map((n) => <button key={n} type="button" aria-pressed={p.maxMinutes === n} onClick={() => put({ maxMinutes: n })}>{t('mc_mp_minutes', { n })}</button>)}</div>
          </div>
          <div>
            <p className="ap-legend">{t('mc_mp_q_days')}</p>
            <div className="ap-chips ap-chips--fit ap-chips--in">{DAYS.map((n) => <button key={n} type="button" aria-pressed={p.days === n} onClick={() => put({ days: n })}>{t('mc_mp_days_n', { n })}</button>)}</div>
          </div>
          <div className="ap-list ap-list--raised">
            <SwitchRow label={t('ap_np_complex')} hint={t('mc_mp_cx_mid_hint')} on={p.complexity === 'medio'} onChange={(v) => put({ complexity: v ? 'medio' : 'facil' })} />
          </div>
        </div>
      )}

      {step === 'shop' && (
        <div className="space-y-5">
          <div className="ap-picks">
            <button type="button" aria-pressed={p.shop === 'auto'} onClick={() => put({ shop: 'auto' })}>
              {t('ap_np_shop_auto')}<small>{t('ap_np_shop_auto_d')}</small>
            </button>
            <button type="button" aria-pressed={p.shop === 'mine'} onClick={() => put({ shop: 'mine' })}>
              {t('ap_np_shop_mine')}<small>{have > 0 ? t('ap_np_shop_mine_n', { count: have }) : t('ap_np_shop_mine_d')}</small>
            </button>
          </div>
          {p.shop === 'mine' && (
            <div className="space-y-5">
              <form onSubmit={(e) => { e.preventDefault(); addFood(); }}>
                <label className="ap-legend" htmlFor="np-food">{t('ap_np_my_foods')}</label>
                <div className="flex gap-2">
                  <input id="np-food" className="ap-input flex-1 min-w-0" value={food} maxLength={80} placeholder={t('mc_mp_my_foods_ph')} onChange={(e) => setFood(e.target.value)} />
                  <button type="submit" className="rk-nav-btn" disabled={!food.trim()}>{t('mc_mp_my_foods_add')}</button>
                </div>
              </form>
              {items.length > 0 && (
                <div className="ap-list ap-list--raised">
                  {items.map((x) => (
                    <div key={x.id} className="ap-item" style={{ cursor: 'default', paddingBlock: 4 }}>
                      <button type="button" className="ap-item-text text-left cursor-pointer" aria-pressed={x.available} onClick={() => onToggleItem(x)}>
                        <span style={{ opacity: x.available ? 1 : 0.5 }}>{x.name}</span><small>{t(x.available ? 'ap_np_have' : 'ap_np_have_not')}</small>
                      </button>
                      <button type="button" className="ap-icon" aria-label={t('ap_delete')} onClick={() => onRemoveItem(x)}><i aria-hidden className="ri-close-line" /></button>
                    </div>
                  ))}
                </div>
              )}
              {PANTRY_GROUPS.map((g) => (
                <div key={g.id}>
                  <p className="ap-legend">{t(g.labelKey)}</p>
                  <div className="ap-chips">{g.items.map((tag) => <button key={tag} type="button" aria-pressed={p.pantry.includes(tag)} onClick={() => togglePantry(tag)}>{t(`mc_mp_ing_${tag}`)}</button>)}</div>
                </div>
              ))}
              {have > 0 && <div className="ap-list ap-list--raised"><SwitchRow label={t('ap_np_only_this')} on={p.onlyPantry} onChange={(v) => put({ onlyPantry: v })} /></div>}
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
