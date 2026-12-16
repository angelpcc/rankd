import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import SegmentedProgress from '@/components/base/SegmentedProgress';

interface Props {
  /** Fechas ISO (YYYY-MM-DD) con actividad registrada. */
  activeDates: Set<string>;
  /** Entrenos completados esta semana y objetivo. */
  done: number;
  total: number;
  onDayClick?: (iso: string) => void;
}

function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Semana actual. El color marca hoy y el visto indica actividad registrada. */
export default function WeekStrip({ activeDates, done, total, onDayClick }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';

  const days = useMemo(() => {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const dow = now.getDay() === 0 ? 6 : now.getDay() - 1; // lunes = 0
    const monday = new Date(now); monday.setDate(now.getDate() - dow);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday); d.setDate(monday.getDate() + i);
      return d;
    });
  }, []);

  const todayISO = iso(new Date());

  return (
    <div className="rs-week">
      <div className="rs-week-days">
        {days.map((d) => {
          const dISO = iso(d);
          const isToday = dISO === todayISO;
          const isPast = dISO < todayISO;
          const active = activeDates.has(dISO);
          return (
            <button
              key={dISO}
              onClick={onDayClick ? () => onDayClick(dISO) : undefined}
              aria-current={isToday ? 'date' : undefined}
              aria-label={d.toLocaleDateString(locale, { dateStyle: 'full' })}
              data-past={isPast}
              data-active={active}
            >
              <span>{d.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')}</span>
              <strong>{d.getDate()}</strong>
              {(isPast || isToday) && active && <i aria-hidden className="ri-check-line" />}
            </button>
          );
        })}
      </div>

      <div className="rs-week-progress">
        <p>
          {t('mc_week_completed', { done, total })}
        </p>
        <SegmentedProgress total={total} done={done} height={5} />
      </div>
    </div>
  );
}
