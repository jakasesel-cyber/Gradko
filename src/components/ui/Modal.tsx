import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from './Button';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: 'md' | 'lg';
}

export function Modal({ open, onClose, title, children, maxWidth = 'lg' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const widthClass = maxWidth === 'md' ? 'max-w-md' : 'max-w-lg';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gradko-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-on-surface/40"
      onClick={onClose}
    >
      <div
        className={`bg-surface border border-outline rounded-lg w-full ${widthClass} max-h-[90vh] overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline">
          <h2 id="gradko-modal-title" className="font-headline text-headline-md text-on-surface">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zapri okno"
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-on-surface-muted hover:bg-surface-subtle"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gradko-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-on-surface/40"
      onClick={onCancel}
    >
      <div
        className="bg-surface border border-outline rounded-lg w-full max-w-md p-gutter-lg flex flex-col gap-gutter-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-gutter-sm">
          <AlertTriangle className="w-6 h-6 text-error shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <h2 id="gradko-confirm-title" className="font-title text-title-md text-on-surface">
              {title}
            </h2>
            <p className="font-body text-body-md text-on-surface-muted">{description}</p>
          </div>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Prekliči
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading} loadingText="Brisanje ...">
            {confirmLabel}
          </Button>
        </footer>
      </div>
    </div>
  );
}
