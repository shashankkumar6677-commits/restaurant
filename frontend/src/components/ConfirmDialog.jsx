import { AlertTriangle, ShieldAlert, X } from 'lucide-react';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog.js';

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  busy = false,
  danger = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useAccessibleDialog(isOpen, () => {
    if (!busy) onCancel?.();
  });

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#000000]/55 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onCancel?.();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
        className="w-full max-w-md overflow-hidden rounded-[4px] border-2 border-[#000000] bg-[#D1D0D0]"
      >
        <div
          className={`flex items-center justify-between border-b border-[#5C4E4E] px-5 py-3.5 text-[#D1D0D0] ${
            danger ? 'noir-texture' : 'bg-[#000000]'
          }`}
        >
          <div className="flex items-center gap-2">
            {danger ? (
              <ShieldAlert className="h-5 w-5 shrink-0 text-[#D1D0D0]" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#D1D0D0]" />
            )}
            <h2
              id="confirm-dialog-title"
              className="font-display text-base font-extrabold tracking-tight uppercase"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-[#D1D0D0]/50 bg-[#000000] text-[#D1D0D0] hover:bg-[#988686] hover:text-[#000000] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <p id="confirm-dialog-desc" className="text-sm leading-relaxed text-[#000000]">
            {message}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-[#988686] pt-4">
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="min-h-[44px] rounded-[4px] border border-[#5C4E4E] bg-[#988686] px-4 py-2 text-sm font-bold text-[#000000] hover:bg-[#D1D0D0] disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirm}
              className="min-h-[44px] rounded-[4px] bg-[#000000] px-5 py-2 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E] disabled:opacity-60"
            >
              {busy ? 'Please wait...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

