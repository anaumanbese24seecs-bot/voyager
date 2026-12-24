import { useEffect } from 'react';
import { useDialogScroll } from '../hooks/useDialogScroll';

export default function Modal({ open, title, onClose, children, footer, size = 'md' }) {
  const bodyRef = useDialogScroll(open);

  useEffect(() => {
    if (!open) return undefined;
    const handler = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      data-lenis-prevent
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div className={`modal-panel modal-${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose} aria-label="Close dialog" type="button">
            ×
          </button>
        </div>
        <div className="modal-body" ref={bodyRef} tabIndex={-1}>
          {children}
        </div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
