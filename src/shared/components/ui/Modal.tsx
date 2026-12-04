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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      {...backdrop}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden transform transition-all flex flex-col max-h-[90vh] ${className ?? ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-100 bg-white/95 backdrop-blur-xs shrink-0 sticky top-0 z-10">
          <div>
            {title && (
              <h4 className="text-xl font-bold text-navy font-display">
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
        <div className="p-6 flex-1 overflow-y-auto">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="flex items-center justify-end gap-3 px-6 py-3.5 border-t border-slate-100 bg-slate-50/90 backdrop-blur-xs shrink-0 sticky bottom-0 z-10">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
