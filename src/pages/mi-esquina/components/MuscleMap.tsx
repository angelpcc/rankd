import '../muscles.css';
import { useTranslation } from 'react-i18next';
import BodyFigure from './BodyFigure';

export type MapGroup = 'chest' | 'shoulders' | 'biceps' | 'triceps' | 'back' | 'core' | 'legs';
export type TrainState = 'none' | 'week' | 'today';

interface Props {
  status: Record<MapGroup, TrainState>;
  /** Tocar un músculo abre el registro con ese grupo ya elegido. */
  onSelect: (g: MapGroup) => void;
}

/** El cuerpo, con lo trabajado esta semana encendido. Se puede tocar. */
export default function MuscleMap({ status, onSelect }: Props) {
  const { t } = useTranslation();
  return (
    <section className="rs-muscles" aria-label={t('mc_str_map_title')}>
      <div className="rs-bodies">
        {(['front', 'back'] as const).map((side) => <BodyFigure key={side} side={side} status={status} onSelect={onSelect} />)}
      </div>
      <p className="rs-legend">
        {(['today', 'week', 'none'] as const).map((s) => <span key={s} data-state={s}>{t(`mc_str_map_${s}`)}</span>)}
      </p>
    </section>
  );
}
