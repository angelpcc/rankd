import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Profile } from '@/lib/supabase';
import { Tabs } from '@/components/app/ui';
import GearChecklist from './GearChecklist';
import GearBrands from './GearBrands';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  mode: 'pro' | 'hobby';
}

/** Material: lo que tienes (y cuándo toca cambiarlo) y marcas de referencia. */
export default function GearHub({ profile, showToast, mode }: Props) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'equipo' | 'marcas'>('equipo');
  return (
    <>
      <Tabs items={[{ id: 'equipo', label: t('mc_gr_tab_gear') }, { id: 'marcas', label: t('mc_gr_tab_brands') }]} value={tab} onChange={(id) => setTab(id as typeof tab)} />
      {tab === 'equipo' ? <GearChecklist profile={profile} showToast={showToast} /> : <GearBrands profile={profile} mode={mode} />}
    </>
  );
}
