import { useTranslation } from 'react-i18next';
import { addDays, isoOf } from '@/lib/week';

/** ¿Cuándo? Hoy, ayer u otro día: casi siempre se apunta lo de hoy. */
export default function DayChips({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const { t, i18n } = useTranslation();
  const today = isoOf(new Date());
  const yesterday = isoOf(addDays(new Date(), -1));
  const other = value !== today && value !== yesterday;
  return (
    <div>
      <p className="ap-legend">{t('ap_str_when')}</p>
      <div className="ap-chips">
        {[[today, 'mc_today'], [yesterday, 'ap_str_yesterday']].map(([d, k]) => <button key={k} type="button" aria-pressed={value === d} onClick={() => onChange(d)}>{t(k)}</button>)}
        <label className="ap-chip ap-date" data-on={other || undefined}>
          {other ? new Date(`${value}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { weekday: 'short', day: 'numeric', month: 'short' }) : t('ap_str_other_day')}
          <input type="date" value={value} max={today} aria-label={t('mc_str_date')} onChange={(e) => e.target.value && onChange(e.target.value)} />
        </label>
      </div>
    </div>
  );
}
