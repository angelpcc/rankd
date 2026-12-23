import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

interface Props {
  title: string;
  onClose: () => void;
  /** Lo que se queda fijo bajo el título: las pestañas. */
  head?: ReactNode;
  /** Qué pestaña se ve: al cambiar, la pantalla empieza otra vez desde arriba. */
  at?: string;
  children: ReactNode;
}

/**
 * Pantalla entera encima de la app, con su flecha para volver: la ficha de un
 * ejercicio, una rutina. Cuelga de <body> por lo mismo que BottomSheet: dentro
 * de un ancestro con `transform`, `position: fixed` deja de ser la pantalla.
 */
export default function FullSheet({ title, onClose, head, at, children }: Props) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      // Con una pantalla encima de otra, Escape cierra solo la de arriba.
      const all = document.querySelectorAll('[role="dialog"]');
      if (e.key === 'Escape' && all[all.length - 1] === box.current) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [onClose]);

  return createPortal((
    <div ref={box} className="ap ap-full" role="dialog" aria-modal="true" aria-label={title}>
      <header className="ap-full-top">
        <button type="button" className="ap-icon" onClick={onClose} aria-label={t('ap_back')}><i aria-hidden className="ri-arrow-left-line" /></button>
        <h1>{title}</h1>
      </header>
      {head}
      <main key={at} className="ap-full-main">{children}</main>
    </div>
  ), document.body);
}
