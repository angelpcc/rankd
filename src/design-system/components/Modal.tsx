import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  footer?: ReactNode;
  closeOnOverlay?: boolean;
  closeLabel?: string;
}

// Native dialogs provide focus containment, background inertness and focus
// restoration. Reference counting also keeps scrolling locked for nested dialogs.
let scrollLocks = 0;
let previousOverflow = '';
function Modal({ open, onClose, title, size = 'md', children, footer, closeOnOverlay = true, closeLabel }: Props) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const startedOnOverlay = useRef(false);
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    if (scrollLocks++ === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    return () => {
      dialog.close();
      if (--scrollLocks === 0) document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return createPortal(
    <dialog ref={ref} className="rk-dialog" aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : t('ui_dialog')}
      onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose(); }}
      onPointerDown={(event) => { startedOnOverlay.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (closeOnOverlay && startedOnOverlay.current && event.target === event.currentTarget) onClose();
        startedOnOverlay.current = false;
      }}>
      {open && <div className="rk-dialog-panel" data-size={size}>
        <header className="rk-dialog-header">
          {title ? <h2 id={titleId} className="rk-dialog-title">{title}</h2> : <span />}
          <button type="button" onClick={onClose} aria-label={closeLabel || t('mc_close')}
            className="rk-dialog-close rk-ds-focus-ring"><i className="ri-close-line" aria-hidden="true" /></button>
        </header>
        <div className="rk-dialog-body">{children}</div>
        {footer && <footer className="rk-dialog-footer">{footer}</footer>}
      </div>}
    </dialog>, document.body,
  );
}

Modal.Footer = function ModalFooter({ children }: { children: ReactNode }) {
  return <div className="flex flex-col sm:flex-row sm:justify-end gap-2">{children}</div>;
};
export default Modal;
