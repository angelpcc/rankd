import { useTranslation } from 'react-i18next';

/** Días de la semana de lunes a domingo, con el número de Date.getDay(). */
const DOWS = [1, 2, 3, 4, 5, 6, 0];
const KEYS = ['mc_wd_sun', 'mc_wd_mon', 'mc_wd_tue', 'mc_wd_wed', 'mc_wd_thu', 'mc_wd_fri', 'mc_wd_sat'];

/** Elegir días de la semana: siete botones en una fila. */
export default function DayPicks({ label, isOn, onPick }: { label: string; isOn: (dow: number) => boolean; onPick: (dow: number) => void }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  return (
    <div className="ag-dows" role="group" aria-label={label}>
      {DOWS.map((n) => (
        <button key={n} type="button" aria-pressed={isOn(n)} onClick={() => onPick(n)}
          aria-label={new Date(2024, 0, 7 + n).toLocaleDateString(locale, { weekday: 'long' })}>{t(KEYS[n])}</button>
      ))}
    </div>
  );
}
