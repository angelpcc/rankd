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
  /** Llega desde Registrar: abre ya la hoja para apuntar un sparring. */
  startNew?: boolean;
}

/**
 * Ring (solo quien compite): combates, sparring y libreta técnica. Se abre
 * tocando el récord del Perfil.
 */
export default function RingHub({ profile, showToast, tab = 'combates', onTab, startNew }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <Tabs value={tab} onChange={onTab} items={[
        { id: 'combates', label: t('mc_rg_fights') },
        { id: 'sparring', label: t('mc_rg_sparring') },
        { id: 'notas', label: t('mc_rg_notes') },
      ]} />
      {tab === 'sparring' && <SparringLog profile={profile} showToast={showToast} startNew={startNew} />}
      {tab === 'combates' && <FightAnalysis profile={profile} showToast={showToast} />}
      {tab === 'notas' && <TechniqueNotes profile={profile} showToast={showToast} />}
    </>
  );
}
