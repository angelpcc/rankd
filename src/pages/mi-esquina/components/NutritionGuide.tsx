import { useTranslation } from 'react-i18next';

/** Lo básico de comer para entrenar. Cada tema se abre al tocarlo. */
export default function NutritionGuide({ isHobby }: { isHobby: boolean }) {
  const { t } = useTranslation();
  const topics = ['hydration', 'before', 'after', isHobby ? 'fatloss' : 'cut', 'supp', 'sleep'];
  return (
    <>
      <div className="ap-list px-4">
        {topics.map((k) => (
          <details key={k} className="ap-fold nu-topic">
            <summary>{t(`mc_ng_${k}_t`)}</summary>
            <p>{t(`mc_ng_${k}_b`)}</p>
          </details>
        ))}
      </div>
      <p className="ap-sub mt-3">{t('mc_ng_disclaimer')}</p>
    </>
  );
}
