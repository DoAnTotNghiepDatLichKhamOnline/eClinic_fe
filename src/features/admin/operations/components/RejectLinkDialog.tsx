import { useState } from "react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { DiscardChangesDialog } from "@/shared/components/ui/DiscardChangesDialog";
import { useOverlayDismiss } from "@/hooks/useOverlayDismiss";
import { useDiscardGuard } from "@/hooks/useDiscardGuard";
import styles from "../../AdminDashboardPage.module.css";

interface RejectLinkDialogProps {
  onCancel: () => void;
  /** Sends the rejection; the parent closes the dialog when it succeeds. */
  onConfirm: (reason: string) => Promise<void>;
}

/** Reason prompt for rejecting a pending profile link. Backdrop / Escape close it, confirming once a reason is typed. */
export function RejectLinkDialog({ onCancel, onConfirm }: RejectLinkDialogProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const guard = useDiscardGuard(reason.trim().length > 0, onCancel);
  const backdrop = useOverlayDismiss({ onDismiss: guard.requestClose, disabled: busy });

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm(reason);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center bg-black/50 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4" {...backdrop}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reject-link-title"
        className="w-full max-w-md rounded-t-xl sm:rounded-xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl max-h-[100dvh] overflow-y-auto overscroll-contain sm:max-h-[90vh]"
      >
        <h3 id="reject-link-title" className="text-base font-bold text-rose-700 mb-2">
          {vi ? "Từ chối liên kết hồ sơ bệnh nhân" : "Reject Profile Linkage"}
        </h3>
        <p className="text-xs text-slate-600 mb-3">
          {vi
            ? "Vui lòng nhập lý do từ chối để thông báo cho người dùng."
            : "Please enter a reason for rejection to notify the user."}
        </p>
        <textarea
          rows={3}
          required
          className="w-full p-2 border rounded text-xs mb-4"
          placeholder={
            vi
              ? "Ví dụ: Thông tin CCCD không trùng khớp với hồ sơ lưu trữ..."
              : "e.g. Identity documents do not match archive..."
          }
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0">
          <button type="button" className={styles.secondaryButton} onClick={onCancel} disabled={busy}>
            {vi ? "Hủy" : "Cancel"}
          </button>
          <button
            type="button"
            className={styles.actionBtnDanger}
            disabled={!reason.trim() || busy}
            onClick={() => void confirm()}
          >
            {vi ? "Xác nhận từ chối" : "Confirm Rejection"}
          </button>
        </div>
      </div>
      <DiscardChangesDialog {...guard.dialog} />
    </div>
  );
}
