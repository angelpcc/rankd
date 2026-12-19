import { useTranslation } from 'react-i18next';

interface Props {
  name: string;
  /** Días seguidos registrando. 0 = sin racha. */
  streak: number;
  /** Sesiones registradas en total; 0 = usuario nuevo. */
  totalSessions: number;
}

function slotOfDay(hour: number): 'night' | 'morning' | 'afternoon' | 'evening' {
  if (hour < 6) return 'night';
  if (hour < 13) return 'morning';
  if (hour < 21) return 'afternoon';
  return 'evening';
}

/** Saludo con la fecha y, si la hay, la racha. */
export default function GreetingLine({ name, streak, totalSessions }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const date = new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <header>
      <h1 className="ap-title">{t(`mc_greet_${slotOfDay(new Date().getHours())}`, { name })}</h1>
      <p className="ap-sub">
        <span className="inline-block first-letter:uppercase">{date}</span>
        {streak > 0 && <> · {streak} {t('mc_greet_pill', { count: streak })}</>}
        {totalSessions === 0 && <> · {t('mc_greet_first')}</>}
      </p>
    </header>
  );
}
