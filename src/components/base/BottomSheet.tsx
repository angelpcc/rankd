import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Hoja de varios pasos: flecha para volver al anterior. */
  onBack?: () => void;
  title?: string;
  children: React.ReactNode;
  /** Contenido fijo al pie (p.ej. el botón "Aplicar"/"Guardar"), separado del scroll. */
  footer?: React.ReactNode;
}

/**
 * Modal que sube desde abajo en móvil y se centra en desktop. Es el mismo
 * recipe que se repetía suelto en QuickRoutines/SupportModal/DashMobileNav
 * (overlay + rounded-t-3xl + safe-area-inset-bottom), extraído aquí para no
 * seguir duplicándolo. El `footer`, si se pasa, queda fuera del área con
 * scroll para que un botón de guardar/aplicar sea siempre alcanzable.
 */
export default function BottomSheet({ open, onClose, onBack, title, children, footer }: Props) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [open, onClose]);

  if (!open) return null;

  // PORTAL a <body>, no en el sitio donde se declara.
  //
  // `position: fixed` deja de medirse contra la pantalla en cuanto un ancestro
  // tiene `transform`, `filter` o `perspective` — y en Mi Esquina los hay por
  // todas partes (.rk-press, .rk-lift, las animaciones de entrada). El
  // resultado era una hoja dibujada cientos de píxeles por debajo del área
  // visible: parecía que el formulario "se quedaba enganchado" y el botón de
  // guardar no se alcanzaba nunca. Colgando de <body> no hay ancestro que
  // pueda capturarla.
  return createPortal((
    <div
      className="fixed inset-x-0 top-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      // `100dvh`, no `100vh`: en el móvil `vh` cuenta la barra del navegador
      // aunque esté visible, así que el pie de la hoja (donde vive el botón de
      // guardar) quedaba POR DEBAJO de la pantalla y parecía que el formulario
      // se quedaba colgado. `dvh` sigue a la altura real visible.
      style={{ height: '100vh', maxHeight: '100dvh' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'var(--scrim)' }} />
      <div role="dialog" aria-modal="true" aria-label={title}
        className="relative w-full sm:max-w-md flex flex-col anim-scale-in"
        style={{ background: 'var(--panel)', borderRadius: 'var(--r-sheet) var(--r-sheet) 0 0', maxHeight: '92%' }}
      >
        <div className={`flex items-center gap-1 pr-2 pt-3 pb-2 flex-shrink-0 ${onBack ? 'pl-2' : 'pl-5'}`}>
          {onBack && <button type="button" onClick={onBack} aria-label={t('ap_back')} className="ap-icon"><i className="ri-arrow-left-line" /></button>}
          <div className="flex-1 min-w-0">{title && <h2 className="ap-title" style={{ fontSize: 28 }}>{title}</h2>}</div>
          <button onClick={onClose} aria-label={t('mc_close')} className="ap-icon"><i className="ri-close-line" /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pt-1 min-h-0" style={{ paddingBottom: footer ? 16 : 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}>
          {children}
        </div>

        {footer && (
          <div
            className="flex-shrink-0 px-5 pt-3"
            style={{ paddingBottom: 'calc(0.9rem + env(safe-area-inset-bottom, 0px))' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  ), document.body);
}
