import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { Stepper } from '@/components/app/ui';

export interface CommonFood {
  id: string; name: string; category: 'protein' | 'carb' | 'fat' | 'veggie' | 'snack';
  calories_per_100g: number; protein_per_100g: number; carbs_per_100g: number; fat_per_100g: number;
}
export interface PickedFood { description: string; calories: number; protein_g: number; carbs_g: number; fat_g: number }

const CATS: { id: CommonFood['category']; key: string }[] = [
  { id: 'protein', key: 'mc_food_cat_protein' }, { id: 'carb', key: 'mc_food_cat_carb' }, { id: 'veggie', key: 'mc_food_cat_veggie' },
  { id: 'fat', key: 'mc_food_cat_fat' }, { id: 'snack', key: 'mc_food_cat_snack' },
];
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Buscar un alimento y decir cuánto: las calorías y los macros salen solos. */
export default function CommonFoodPicker({ onPick, onClose }: { onPick: (food: PickedFood) => void; onClose: () => void }) {
  const { t } = useTranslation();
  const [foods, setFoods] = useState<CommonFood[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [food, setFood] = useState<CommonFood | null>(null);
  const [grams, setGrams] = useState(100);

  useEffect(() => {
    supabase.from('common_foods').select('*').order('name', { ascending: true })
      .then(({ data }) => { setFoods((data || []) as CommonFood[]); setLoading(false); });
  }, []);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? foods.filter((f) => f.name.toLowerCase().includes(q)) : foods;
    return CATS.map((c) => ({ ...c, items: list.filter((f) => f.category === c.id) })).filter((g) => g.items.length > 0);
  }, [foods, query]);

  const of = (per100: number) => (per100 * grams) / 100;

  if (food) {
    return (
      <BottomSheet open onClose={() => setFood(null)} title={food.name}
        footer={(
          <button type="button" className="rk-cta w-full" disabled={!grams} onClick={() => onPick({
            description: `${food.name} (${grams} g)`, calories: Math.round(of(food.calories_per_100g)),
            protein_g: r1(of(food.protein_per_100g)), carbs_g: r1(of(food.carbs_per_100g)), fat_g: r1(of(food.fat_per_100g)),
          })}>{t('mc_food_picker_add')}</button>
        )}>
        <Stepper label={t('mc_food_picker_grams')} unit="g" value={grams} step={25} min={5} max={2000} onChange={setGrams} />
        <div className="ap-figs mt-6" style={{ background: 'var(--raised)' }}>
          <div className="ap-fig"><strong>{Math.round(of(food.calories_per_100g))}</strong><span>kcal</span></div>
          <div className="ap-fig"><strong>{Math.round(of(food.protein_per_100g))}<small>g</small></strong><span>{t('ap_protein')}</span></div>
          <div className="ap-fig"><strong>{Math.round(of(food.carbs_per_100g))}<small>g</small></strong><span>{t('ap_carbs')}</span></div>
          <div className="ap-fig"><strong>{Math.round(of(food.fat_per_100g))}<small>g</small></strong><span>{t('ap_fat')}</span></div>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet open onClose={onClose} title={t('mc_food_picker_title')}>
      <input className="ap-input mb-4" type="search" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('mc_food_picker_search')} aria-label={t('mc_food_picker_search')} />
      {!loading && groups.length === 0 && <p className="ap-sub">{t('mc_food_picker_empty')}</p>}
      <div className="space-y-5">
        {groups.map((g) => (
          <div key={g.id}>
            <p className="ap-legend">{t(g.key)}</p>
            <div className="ap-list ap-list--raised">
              {g.items.map((f) => (
                <button key={f.id} type="button" className="ap-item" onClick={() => { setFood(f); setGrams(100); }}>
                  <span className="ap-item-text"><span>{f.name}</span></span>
                  <span className="ap-item-value">{Math.round(f.calories_per_100g)} kcal / 100 g</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </BottomSheet>
  );
}
