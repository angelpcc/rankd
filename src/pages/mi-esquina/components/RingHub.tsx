import { useTranslation } from 'react-i18next';
import type { Profile } from '@/lib/supabase';
import { Tabs } from '@/components/app/ui';
import SparringLog from './SparringLog';
import FightAnalysis from './FightAnalysis';
import TechniqueNotes from './TechniqueNotes';
import '../fuerza.css';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  tab?: string;
  onTab: (id: string) => void;
}

/**
 * Ring (solo quien compite): sparring, combates y libreta técnica. Los
 * documentos de competición están en Perfil.
 */
export default function RingHub({ profile, showToast, tab = 'sparring', onTab }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <Tabs value={tab} onChange={onTab} items={[
        { id: 'sparring', label: t('mc_rg_sparring') },
        { id: 'combates', label: t('mc_rg_fights') },
        { id: 'notas', label: t('mc_rg_notes') },
      ]} />
      {tab === 'sparring' && <SparringLog profile={profile} showToast={showToast} />}
      {tab === 'combates' && <FightAnalysis profile={profile} showToast={showToast} />}
      {tab === 'notas' && <TechniqueNotes profile={profile} showToast={showToast} />}
    </>
  );
}
