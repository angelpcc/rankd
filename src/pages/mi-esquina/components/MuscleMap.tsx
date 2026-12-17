import { useTranslation } from 'react-i18next';
import BodyFigure from './BodyFigure';
import '../muscles.css';

export type MapGroup = 'chest' | 'shoulders' | 'biceps' | 'triceps' | 'back' | 'core' | 'legs';
export type TrainState = 'none' | 'week' | 'today';

interface Props {
  status: Record<MapGroup, TrainState>;
  /** El muñeco es solo un SELECTOR: tocar un músculo abre el formulario de esa
   * zona (ejercicio + peso + reps + series). No registra nada por sí mismo. */
  onSelect: (g: MapGroup) => void;
}

const GROUPS: MapGroup[] = ['chest', 'shoulders', 'biceps', 'triceps', 'back', 'core', 'legs'];

export default function MuscleMap({ status, onSelect }: Props) {
  const { t } = useTranslation();
  return (
    <section className="rk-card rs-muscles">
      <h2 className="rs-kicker">{t('mc_str_map_title')}</h2>
      <div className="rs-bodies">
        {(['front', 'back'] as const).map(side => (
          <figure key={side}>
            <BodyFigure side={side} status={status} onSelect={onSelect} />
            <figcaption>{t(`mc_str_map_${side}`)}</figcaption>
          </figure>
        ))}
      </div>
      <div className="rs-legend">
        {(['today', 'week', 'none'] as const).map(state => (
          <span key={state} data-state={state}>{t(`mc_str_map_${state}`)}</span>
        ))}
      </div>
      <div className="rs-muscle-list">
        {GROUPS.map(g => (
          <button key={g} type="button" onClick={() => onSelect(g)} data-zone={g} data-state={status[g]}>
            {t(`mc_str_mg_${g}`)}
            <span className="sr-only"> {t(`mc_str_map_${status[g]}`)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
