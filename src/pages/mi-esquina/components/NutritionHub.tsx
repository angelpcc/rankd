import '../nutricion.css';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Profile } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { Tabs } from '@/components/app/ui';
import DayIntake from './DayIntake';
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
];

/** Nutrición: lo de hoy (con el agua), el plan de la semana y los suplementos. */
export default function NutritionHub({ profile, showToast, isHobby, tab, onTab }: Props) {
  const { t } = useTranslation();
  const active = TABS.some((x) => x.id === tab) ? (tab as string) : 'diario';
  // Sube cuando cambia lo apuntado hoy: las cifras de arriba se releen.
  const [diary, setDiary] = useState(0);
  const [guide, setGuide] = useState(false);
  const changed = () => setDiary((k) => k + 1);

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
      <footer className="nu-foot">
        <p>{t('ap_nu_safety_short')}</p>
        <button type="button" onClick={() => setGuide(true)}><i aria-hidden className="ri-book-open-line" />{t('ap_nu_guide_link')}</button>
      </footer>

      <BottomSheet open={guide} onClose={() => setGuide(false)} title={t('mc_ng_tab_guide')}><NutritionGuide isHobby={isHobby} /></BottomSheet>
    </>
  );
}
