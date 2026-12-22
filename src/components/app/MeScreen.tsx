import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Profile } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { loadLanguage } from '@/i18n';
import { initialsOf } from '@/lib/initials';
import BottomSheet from '@/components/base/BottomSheet';
import SupportModal from '@/components/feature/SupportModal';
import SettingsModal from '@/pages/mi-esquina/components/SettingsModal';
import { BrandsStrip, NewsStrip } from './Discover';
import { PhotoTile } from './Tiles';
import { showToast } from './toast';
import { BlockHead, Item } from './ui';

/** Foto, nombre y una línea de quién es. Encabeza el Perfil de cualquier cuenta. */
export function MeHeader({ name, avatar, line, onEdit, editLabel }: {
  name: string; avatar?: string | null; line?: ReactNode; onEdit?: () => void; editLabel?: string;
}) {
  const { t } = useTranslation();
  return (
    <header className="me">
      {avatar ? <img src={avatar} alt="" /> : <span className="me-initials" aria-hidden>{initialsOf(name, 'R')}</span>}
      <div className="min-w-0 flex-1">
        <h1 className="ap-title">{name}</h1>
        {line && <p className="ap-sub">{line}</p>}
      </div>
      {onEdit && <button type="button" className="rk-nav-btn" onClick={onEdit}>{editLabel || t('mc_edit')}</button>}
    </header>
  );
}

/**
 * Lo común del Perfil de todas las cuentas: marcas, noticias y directorios a la
 * vista, y los ajustes recogidos en una sola hoja. Cada cuenta pone encima lo
 * suyo (children) y, tras las marcas, sus accesos (own).
 */
export default function MeScreen({ profile, children, own }: { profile: Profile; children?: ReactNode; own?: ReactNode }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [sheet, setSheet] = useState<'settings' | 'lang' | 'help' | 'alerts' | null>(null);
  const isFighter = profile.user_type === 'fighter';
  const lang = i18n.language?.startsWith('en') ? 'en' : 'es';

  // Con carga completa: navegando por dentro, la pantalla protegida ganaba la
  // carrera y se acababa en el formulario de acceso en vez de en la portada.
  const leave = async () => { await signOut(); window.location.replace('/'); };

  const setLang = async (next: 'es' | 'en') => {
    await loadLanguage(next).catch(() => { /* sin red: se queda como está */ });
    await i18n.changeLanguage(next);
    setSheet(null);
  };

  return (
    <>
      {children}

      {profile.user_type !== 'brand' && <BrandsStrip />}
      {own}
      <NewsStrip />

      <BlockHead title={t('ap_discover')} />
      <div className={isFighter ? 'ti-two' : 'grid'}>
        {isFighter && <PhotoTile image="guantes" label={t('ap_nav_fighters')} onClick={() => navigate('/fighters')} />}
        <PhotoTile image="evento" label={t('ap_nav_events')} onClick={() => navigate('/eventos')} />
      </div>

      <div className="ap-list" style={{ marginTop: 28 }}>
        <Item icon="ri-settings-3-line" label={t('ap_settings')} hint={t(isFighter ? 'ap_settings_hint' : 'ap_settings_hint_org')} onClick={() => setSheet('settings')} />
      </div>

      <BottomSheet open={sheet === 'settings'} onClose={() => setSheet(null)} title={t('ap_settings')}>
        <div className="ap-list ap-list--raised">
          {isFighter && <Item icon="ri-notification-3-line" label={t('ap_alerts')} onClick={() => setSheet('alerts')} />}
          {isFighter && (
            <Item icon="ri-file-chart-line" label={t('ap_report')} hint={t('ap_report_hint')}
              onClick={() => window.open('/mi-esquina/informe/imprimir', '_blank', 'noopener')} />
          )}
          <Item icon="ri-global-line" label={t('ap_language')} value={lang === 'es' ? 'Español' : 'English'} onClick={() => setSheet('lang')} />
          <Item icon="ri-question-line" label={t('ap_help')} onClick={() => setSheet('help')} />
          {isFighter && <Item icon="ri-compass-3-line" label={t('mc_nav_advisor')} value={t('ap_soon')} disabled />}
        </div>
        <div className="ap-list ap-list--raised">
          <Item icon="ri-logout-box-r-line" label={t('nav_sign_out')} onClick={leave} />
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === 'lang'} onClose={() => setSheet(null)} onBack={() => setSheet('settings')} title={t('ap_language')}>
        <div className="ap-chips" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
          <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')}>Español</button>
          <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
        </div>
      </BottomSheet>
      <SupportModal open={sheet === 'help'} onClose={() => setSheet(null)} />
      {sheet === 'alerts' && <SettingsModal profile={profile} showToast={showToast} onClose={() => setSheet(null)} />}
    </>
  );
}
