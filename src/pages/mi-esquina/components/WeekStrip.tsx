import { useTranslation } from 'react-i18next';
import { currentWeek, localISO } from '../lib/trainingSummary';

interface Props {
  /** Días (AAAA-MM-DD) con algo registrado. */
  activeDates: Set<string>;
  onDayClick: (iso: string) => void;
}

/** La semana: hoy resaltado y una raya verde en los días entrenados. */
export default function WeekStrip({ activeDates, onDayClick }: Props) {
  const { i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const today = localISO(new Date());

  return (
    <div className="wk">
      {currentWeek().map((iso) => {
        const d = new Date(iso + 'T12:00:00');
        return (
          <button key={iso} type="button" onClick={() => onDayClick(iso)}
            aria-current={iso === today ? 'date' : undefined}
            aria-label={d.toLocaleDateString(locale, { dateStyle: 'full' })}
            data-past={iso < today} data-active={activeDates.has(iso)}>
            <span>{d.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')}</span>
            <strong>{d.getDate()}</strong>
            <i aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
