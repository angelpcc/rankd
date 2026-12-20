import { useTranslation } from 'react-i18next';

// Capturas reales de la app con la cuenta de prueba. Si cambian las pantallas,
// hay que volver a hacerlas (public/images/app).
const SHOTS = ['hoy', 'agenda', 'fuerza', 'peso', 'ritmo'] as const;

/** Mi Esquina por dentro: se pasa con el dedo. */
export default function AppTour() {
  const { t } = useTranslation();
  return (
    <ul className="ho-tour" tabIndex={0} aria-label={t('ap_ho_tour')}>
      {SHOTS.map((s) => (
        <li key={s}>
          <img src={`/images/app/${s}.webp`} width={390} height={700} alt="" loading="lazy" decoding="async" />
          <b>{t(`ap_ho_${s}`)}</b>
          <p>{t(`ap_ho_${s}d`)}</p>
        </li>
      ))}
    </ul>
  );
}
