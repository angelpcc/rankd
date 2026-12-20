import { useTranslation } from 'react-i18next';
import { techniqueFor } from '../lib/exerciseTechnique';

interface Props {
  name: string;
  /** Qué decir si el ejercicio no tiene ficha escrita. */
  fallback?: string;
}

/** Cómo se hace un ejercicio: puntos de técnica y errores típicos. */
export default function ExerciseTechniqueCard({ name, fallback }: Props) {
  const { t, i18n } = useTranslation();
  const f = techniqueFor(name, i18n.language === 'en' ? 'en' : 'es');
  if (!f || (f.technique.length === 0 && f.mistakes.length === 0)) return fallback ? <p className="ap-sub">{fallback}</p> : null;

  const block = (title: string, icon: string, color: string, list: string[]) => list.length > 0 && (
    <div>
      <p className="ap-legend">{title}</p>
      <ul className="st-tips">
        {list.map((x) => <li key={x}><i aria-hidden className={icon} style={{ color }} />{x}</li>)}
      </ul>
    </div>
  );
  return (
    <div className="space-y-5 py-1">
      {block(t('mc_mob_how'), 'ri-check-line', 'var(--ok)', f.technique)}
      {block(t('mc_ex_tech_mistakes'), 'ri-close-line', 'var(--red-ink)', f.mistakes)}
      {f.secondary.length > 0 && <p className="ap-sub">{t('ap_str_also', { what: f.secondary.map((m) => t(`mc_str_mg_${m}`)).join(', ') })}</p>}
    </div>
  );
}
