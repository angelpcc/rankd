import EditorialArt from '@/design-system/EditorialArt';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import Navbar from '@/pages/home/components/Navbar';
import Footer from '@/pages/home/components/Footer';

// Vista previa pública de "Mi Esquina" — bloqueada hasta crear cuenta
export default function EsquinaPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();

  useSEO({
    title: 'Mi Esquina — Tu diario de entrenamiento | RANKD',
    description: 'Registra tus entrenamientos, mantén tu racha, planifica tus sesiones y lleva tu preparación al siguiente nivel. Gratis en RANKD.',
  });

  const goCta = () => navigate(user ? '/mi-esquina' : '/auth');

  const previewSessions = [
    { id: 'sparring', icon: 'ri-boxing-line', label: t('esl_ps_sparring'), time: '90 min', fire: 4, note: t('esl_ps_sparring_note') },
    { id: 'cardio', icon: 'ri-run-line', label: t('esl_ps_cardio'), time: '45 min', fire: 3, note: t('esl_ps_cardio_note') },
    { id: 'strength', icon: 'ri-hammer-line', label: t('esl_ps_strength'), time: '60 min', fire: 4, note: t('esl_ps_strength_note') },
    { id: 'technique', icon: 'ri-focus-3-line', label: t('esl_ps_technique'), time: '75 min', fire: 2, note: t('esl_ps_technique_note') },
  ];

  return (
    <div className="min-h-screen ringside rs-public">
      <Navbar />

      {/* HERO */}
      <section className="rs-masthead">
        <EditorialArt subject="barra" />
        <div className="rs-wrap">
          <p className="rs-kicker">{t('esl_members')}</p>
          <h1 className="rs-title">{t('esl_title_1')} <em>{t('esl_title_2')}</em></h1>
          <p className="rs-standfirst">{t('esl_sub')}</p>
          <button onClick={goCta} className="rs-action">
            {user ? t('esl_cta_go') : t('esl_cta_join')}
          </button>
        </div>
      </section>

      <section className="rs-wrap rs-sample">
        <div>
          <h2 className="rs-kicker">{t('esl_sample')}</h2>
          <ul>
            {previewSessions.map(session => (
              <li key={session.id}>
                <i className={session.icon} aria-hidden />
                <div>
                  <h3>{session.label}</h3>
                  <p>{session.note}</p>
                </div>
                <span>{session.time}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rs-sample-info">
          {[
            { id: 'diary', icon: 'ri-calendar-check-line', title: t('esl_f1_title'), desc: t('esl_f1_desc') },
            { id: 'progress', icon: 'ri-fire-line', title: t('esl_f2_title'), desc: t('esl_f2_desc') },
            { id: 'ai', icon: 'ri-chat-3-line', title: t('esl_f3_title'), desc: t('esl_f3_desc'), soon: true },
            { id: 'everyone', icon: 'ri-heart-pulse-line', title: t('esl_f4_title'), desc: t('esl_f4_desc') },
          ].map((f) => (
            <div key={f.id}>
              <i className={f.icon} aria-hidden />
              <div>
                <h3>{f.title} {f.soon && <small>{t('esl_soon')}</small>}</h3>
                <p>{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
}
