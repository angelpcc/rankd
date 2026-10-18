import { useTranslation } from 'react-i18next';
import { currentWeek, localISO } from '../lib/trainingSummary';

interface Props {
  activeDates: Set<string>;
  plannedDates?: Set<string>;
  selectedDate?: string;
  onDayClick?: (iso: string) => void;
}

export default function WeekStrip({ activeDates, plannedDates, selectedDate, onDayClick }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('en') ? 'en-GB' : 'es-ES';
  const today = localISO(new Date());
  return <div className="rk-week-picker" role="group" aria-label={t('daily_choose_day')}>
    {currentWeek().map(date => {
      const d = new Date(date + 'T12:00:00');
      const active = activeDates.has(date), planned = plannedDates?.has(date);
      return <button type="button" key={date} onClick={() => onDayClick?.(date)}
        aria-pressed={date === selectedDate} aria-current={date === today ? 'date' : undefined}
        aria-label={`${d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}${active ? ', ' + t('daily_recorded') : planned ? ', ' + t('daily_planned') : ''}`}
        className="rk-week-day">
        <span>{d.toLocaleDateString(locale, { weekday: 'narrow' })}</span>
        <strong>{d.getDate()}</strong>
        <i aria-hidden className={active ? 'ri-check-line' : planned ? 'ri-circle-fill' : 'ri-subtract-line'} />
      </button>;
    })}
  </div>;
}
