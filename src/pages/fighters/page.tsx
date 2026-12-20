import { useTranslation } from 'react-i18next';
import { useSEO } from '@/hooks/useSEO';
import FighterFinder from '@/components/app/FighterFinder';
import PublicPage from '@/components/app/PublicPage';
import { ScreenHead } from '@/components/app/ui';

/** Directorio público de peleadores. */
export default function FightersPage() {
  const { t } = useTranslation();
  useSEO({ title: `${t('ap_nav_fighters')} | RANKD`, description: t('ap_pe_seo') });
  return (
    <PublicPage>
      <ScreenHead title={t('ap_nav_fighters')} sub={t('ap_pe_sub')} />
      <FighterFinder />
    </PublicPage>
  );
}
