import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useNotifications, notifStyle, notifTimeAgo } from '@/hooks/useNotifications';
import BottomSheet from '@/components/base/BottomSheet';
import { Empty } from '@/components/app/ui';

interface Props {
  userId: string;
  /** Peleadores: además de mostrar avisos, genera los recordatorios de entreno. */
  reminders?: boolean;
}

/** Campana de la barra de arriba. La lista sube desde abajo, como el resto. */
export default function NotificationBell({ userId, reminders }: Props) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const { items, unread, loading, available, markRead, markAllRead, remove } = useNotifications(userId, { reminders });

  // Si la tabla aún no existe (migración sin aplicar), la campana no se muestra.
  if (!available) return null;

  const openItem = (id: string, link: string | null, isRead: boolean) => {
    if (!isRead) markRead(id);
    setOpen(false);
    if (link) navigate(link);
  };

  return (
    <>
      <button type="button" className="ap-icon" onClick={() => setOpen(true)} aria-label={unread ? t('ap_alerts_unread', { count: unread }) : t('ap_alerts')}>
        <i aria-hidden className="ri-notification-3-line" />
        {unread > 0 && <span className="ap-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>

      <BottomSheet open={open} onClose={() => setOpen(false)} title={t('ap_alerts')}
        footer={unread > 0 ? <button type="button" className="rk-nav-btn w-full" onClick={markAllRead}>{t('ap_mark_read')}</button> : undefined}>
        {!loading && items.length === 0 && <Empty icon="ri-notification-off-line" title={t('ap_alerts_empty')} text={t('ap_alerts_empty_text')} />}
        {items.length > 0 && (
          <div className="ap-list ap-list--raised">
            {items.map((n) => (
              <div key={n.id} className="ap-item" style={{ cursor: 'default', opacity: n.read_at ? 0.65 : 1 }}>
                <i aria-hidden className={notifStyle(n.kind).icon} />
                <button type="button" className="ap-item-text text-left cursor-pointer" onClick={() => openItem(n.id, n.link, !!n.read_at)}>
                  <span>{n.title}</span>
                  <small>{[n.body, notifTimeAgo(n.created_at, i18n.language)].filter(Boolean).join(' · ')}</small>
                </button>
                <button type="button" className="ap-icon" style={{ fontSize: 18 }} onClick={() => remove(n.id)} aria-label={t('ap_dismiss')}><i aria-hidden className="ri-close-line" /></button>
              </div>
            ))}
          </div>
        )}
      </BottomSheet>
    </>
  );
}
