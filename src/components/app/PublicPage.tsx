import '@/design-system/ringside.css';
import './public.css';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import Navbar from '@/pages/home/components/Navbar';
import Footer from '@/pages/home/components/Footer';

/**
 * El marco de las páginas que se ven sin cuenta. Con la sesión iniciada son una
 * pantalla más de la app: mismas barras y sin el pie de la web.
 */
export default function PublicPage({ wide, children }: { wide?: boolean; children: ReactNode }) {
  const { user } = useAuth();
  return (
    <div className="ap">
      <Navbar />
      <main className={`ap-main ${wide ? 'ap-main--wide' : ''}`}>{children}</main>
      {!user && <Footer />}
    </div>
  );
}

/** A estas fichas se llega desde muchos sitios: se vuelve a donde se estaba. */
export function BackLink({ to }: { to: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <button type="button" className="ap-more fi-back" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(to))}>
      <i aria-hidden className="ri-arrow-left-line" />{t('ap_back')}
    </button>
  );
}

/** Cabecera de la ficha de una marca, una promotora o un gimnasio. */
export function OrgTop({ name, logo, icon, verified, line, rating }: {
  name: string; logo?: string | null; icon: string; verified?: boolean | null; line?: string; rating?: { avg: number; n: number } | null;
}) {
  const { t, i18n } = useTranslation();
  return (
    <header className="fi-top fi-top--org">
      {logo ? <img src={logo} alt="" /> : <span aria-hidden><i className={icon} /></span>}
      <div>
        <h1>{name}{verified && <i aria-label={t('vp_verified')} className="ri-verified-badge-fill ap-verified" />}</h1>
        {line && <p>{line}</p>}
        {!!rating?.n && <p><i aria-hidden className="ri-star-fill" /> {rating.avg.toLocaleString(i18n.language, { maximumFractionDigits: 1 })} · {t(rating.n === 1 ? 'rv_count_one' : 'rv_count_n', { n: rating.n })}</p>}
      </div>
    </header>
  );
}
