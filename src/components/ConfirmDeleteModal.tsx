import { AlertTriangle, Trash2, X } from 'lucide-react';
import React from 'react';

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  itemName: string;
  description?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  open,
  title,
  itemName,
  description,
  confirmLabel = 'Xác nhận xóa',
  onConfirm,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-surface border border-line shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-line-soft flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-error-bg text-error-fg flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 id="confirm-delete-title" className="font-headline text-base font-bold text-ink">
                {title}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Thao tác này không thể hoàn tác.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-2">
          <p className="text-sm text-ink leading-relaxed">
            Bạn có chắc chắn muốn xóa <strong className="font-bold text-error-fg">{itemName}</strong>?
          </p>
          {description && (
            <p className="text-xs text-ink-muted leading-relaxed">{description}</p>
          )}
        </div>

        <div className="px-5 py-3.5 bg-canvas border-t border-line-soft flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-line bg-surface hover:bg-surface-soft text-xs font-semibold text-ink cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-error hover:opacity-90 text-xs font-bold text-pure-white cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
