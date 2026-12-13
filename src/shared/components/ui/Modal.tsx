import type { ReactNode } from "react";
import { X } from "lucide-react";
import { useOverlayDismiss } from "@/hooks/useOverlayDismiss";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl";
  className?: string;
  /** Close on a click on the backdrop itself (never on clicks bubbling from inside). */
  closeOnBackdropClick?: boolean;
  /** Backdrop click and Escape call this instead of onClose, e.g. to confirm discarding a typed form. */
  onDismiss?: () => void;
  /** While true (a submit in flight) nothing closes the modal: backdrop, Escape and the X are inert. */
  busy?: boolean;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = "md",
  className,
  closeOnBackdropClick = false,
  onDismiss,
  busy = false,
}: ModalProps) {
  const backdrop = useOverlayDismiss({
    open: isOpen,
    onDismiss: onDismiss ?? onClose,
    disabled: busy,
    closeOnBackdrop: closeOnBackdropClick,
  });

  if (!isOpen) return null;

  const maxWidthClass = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  }[maxWidth];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm animate-fade-in p-0 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      {...backdrop}
    >
      <div
        className={`flex max-h-[100dvh] w-full flex-col overflow-hidden overscroll-contain rounded-t-2xl border border-slate-100 bg-white shadow-2xl transform transition-all sm:max-h-[90vh] sm:rounded-2xl ${maxWidthClass} ${className ?? ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 bg-white/95 px-4 py-4 backdrop-blur-xs sm:px-6">
          <div className="min-w-0">
            {title && (
              <h4 className="font-display text-lg font-bold text-navy sm:text-xl">
                {title}
              </h4>
            )}
            {description && (
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="sticky bottom-0 z-10 flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-slate-100 bg-slate-50/90 px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-xs sm:flex-row sm:items-center sm:gap-3 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
