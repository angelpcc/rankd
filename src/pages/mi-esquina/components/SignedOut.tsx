import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import RankdLogo from '@/components/base/RankdLogo';

/** Mi Esquina sin sesión: qué hay dentro y cómo entrar. */
export default function SignedOut() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <main className="ap flex flex-col justify-end" style={{ padding: '24px 20px calc(28px + var(--safe-bottom))', maxWidth: 520, marginInline: 'auto' }}>
      <a href="/beta" aria-label="RANKD" className="absolute top-0 pt-6"><RankdLogo /></a>
      <h1 className="ap-title" style={{ fontSize: 52 }}>{t('mc_here_root')}</h1>
      <p className="ap-sub" style={{ fontSize: 16, color: 'var(--body)' }}>{t('ap_out_text')}</p>
      <ul className="mt-6 mb-8 space-y-4">
        {[['ri-calendar-line', 'ap_out_1'], ['ri-scales-2-line', 'ap_out_2'], ['ri-boxing-line', 'ap_out_3']].map(([icon, k]) => (
          <li key={k} className="flex items-center gap-4" style={{ color: 'var(--body)' }}><i aria-hidden className={`${icon} text-xl`} />{t(k)}</li>
        ))}
      </ul>
      <button className="rk-cta w-full" onClick={() => navigate('/auth')}>{t('nav_sign_in')}</button>
      <button className="rk-nav-btn w-full mt-3" onClick={() => navigate('/registro')}>{t('ap_out_signup')}</button>
    </main>
  );
}
