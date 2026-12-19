import '../nutricion.css';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingColumn } from '@/lib/dbState';
import { Tabs } from '@/components/app/ui';
import type { NutritionAnalysis } from '@/services/nutritionAnalysis';
import { isoOf } from '../lib/dayPlan';
import DayIntake from './DayIntake';
import FoodPhotoAnalyzer from './FoodPhotoAnalyzer';
import MealLog from './MealLog';
import MealPlanner from './MealPlanner';
import NutritionGuide from './NutritionGuide';
import SupplementTracker from './SupplementTracker';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  isHobby: boolean;
  tab?: string;
  onTab: (id: string) => void;
}

const TABS = [
  { id: 'diario', key: 'mc_ng_tab_diary' },
  { id: 'plan', key: 'ap_nu_plan' },
  { id: 'suplementos', key: 'mc_ng_tab_supplements' },
  { id: 'foto', key: 'mc_ng_tab_photo' },
  { id: 'guia', key: 'mc_ng_tab_guide' },
];

/** Nutrición: lo de hoy (con el agua), el plan de la semana y los suplementos. */
export default function NutritionHub({ profile, showToast, isHobby, tab, onTab }: Props) {
  const { t } = useTranslation();
  const active = TABS.some((x) => x.id === tab) ? (tab as string) : 'diario';
  // Sube cuando cambia lo apuntado hoy: las cifras de arriba se releen.
  const [diary, setDiary] = useState(0);
  const changed = () => setDiary((k) => k + 1);

  // Si falla, lanza para que el análisis no diga "guardado" en falso.
  const savePhoto = async (a: NutritionAnalysis) => {
    const h = new Date().getHours();
    const row = {
      fighter_profile_id: profile.id, entry_date: isoOf(new Date()), meal_type: h < 11 ? 'desayuno' : h < 16 ? 'comida' : h < 20 ? 'snack' : 'cena',
      description: a.alimentos.map((x) => x.nombre).join(', ') || t('mc_food_photo_title'),
    };
    let { error } = await supabase.from('meal_entries').insert({
      ...row, calories: Math.round(a.total.calorias), protein_g: Math.round(a.total.proteina),
      carbs_g: Math.round(a.total.carbohidratos), fat_g: Math.round(a.total.grasas),
    });
    if (error && isMissingColumn(error)) ({ error } = await supabase.from('meal_entries').insert(row));
    if (error) { showToast(t('error_save'), 'error'); throw error; }
  };

  return (
    <>
      <Tabs items={TABS.map((x) => ({ id: x.id, label: t(x.key) }))} value={active} onChange={onTab} />
      {active === 'diario' && (
        <div className="space-y-3">
          <DayIntake profile={profile} showToast={showToast} refreshKey={diary} />
          <MealLog profile={profile} showToast={showToast} onChange={changed} />
        </div>
      )}
      {active === 'plan' && <MealPlanner profile={profile} showToast={showToast} onMealLogged={changed} />}
      {active === 'suplementos' && <SupplementTracker profile={profile} showToast={showToast} />}
      {active === 'foto' && <FoodPhotoAnalyzer showToast={showToast} onSave={savePhoto} />}
      {active === 'guia' && <NutritionGuide isHobby={isHobby} />}
      <p className="ap-sub mt-8">{t('mc_ng_safety_banner')}</p>
    </>
  );
}
