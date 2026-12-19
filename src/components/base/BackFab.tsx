import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// Pantallas con su propia flecha o con la barra de abajo: aquí no hace falta.
const HIDE = [/^\/$/, /^\/beta/, /^\/app/, /^\/mi-esquina/, /^\/dashboard/, /^\/club/];

/**
 * Volver atrás, solo con RANKD instalada como app (en ese modo no existe la
 * flecha del navegador; lo controla el CSS). Va encima de la barra de abajo.
 */
export default function BackFab() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  if (HIDE.some((re) => re.test(pathname)) || window.history.length <= 1) return null;
  return (
    <button type="button" className="rk-back-fab" aria-label={t('ap_back')} onClick={() => navigate(-1)}>
      <i aria-hidden className="ri-arrow-left-line" />
    </button>
  );
}
