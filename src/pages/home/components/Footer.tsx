import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import SupportModal from '@/components/feature/SupportModal';

const NAV = [
  { key: 'nav_directory', href: '/fighters' },
  { key: 'nav_events', href: '/eventos' },
  { key: 'nav_news', href: '/noticias' },
  { key: 'nav_brands', href: '/brands' },
  { key: 'nav_promoters', href: '/promotoras' },
  { key: 'nav_how_it_works', href: '/como-funciona' },
];
const LEGAL = [
  { key: 'footer_legal_notice', href: '/aviso-legal' },
  { key: 'footer_terms', href: '/terms' },
  { key: 'footer_privacy', href: '/privacidad' },
];

/** Pie de las páginas públicas. Con la sesión iniciada no sale: todo eso está en Perfil. */
export default function Footer() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [support, setSupport] = useState(false);
  if (user) return null;

  const link = (l: { key: string; href: string }) => (
    <a key={l.href} href={l.href} onClick={(e) => { e.preventDefault(); navigate(l.href); }}>{t(l.key)}</a>
  );

  return (
    <footer className="ft">
      <div className="ft-in">
        <div>
          <p className="ap-logo" style={{ cursor: 'default' }}>RAN<span>KD</span></p>
          <p className="ap-sub" style={{ maxWidth: 340 }}>{t('footer_description')}</p>
        </div>
        <nav aria-label={t('footer_navigation')}>{NAV.map(link)}</nav>
        <nav aria-label={t('footer_contact')}>
          <a href="mailto:hola@rankd.com">hola@rankd.com</a>
          <a href="tel:638933153">638 933 153</a>
          <a href="https://www.instagram.com/RANKD.__" target="_blank" rel="noopener noreferrer">Instagram</a>
          <button type="button" onClick={() => setSupport(true)}>{t('ap_help')}</button>
        </nav>
      </div>
      <div className="ft-in ft-legal">
        <span>© {new Date().getFullYear()} RANKD</span>
        {LEGAL.map(link)}
      </div>
      <SupportModal open={support} onClose={() => setSupport(false)} />
    </footer>
  );
}
