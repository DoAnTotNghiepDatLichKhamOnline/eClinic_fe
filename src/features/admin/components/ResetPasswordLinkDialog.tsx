import { useState } from "react";
import { KeyRound } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { useIdentityActions } from "@/hooks/useIdentity";
import { getApiErrorMessage } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";
import type { TaiKhoanDoiTrangThai } from "@/types/auth.type";

interface ResetPasswordLinkDialogProps {
  user: TaiKhoanDoiTrangThai;
  onClose: () => void;
}

/**
 * Confirms and sends a password reset link to the account's email. The admin never sees the password.
 * A BE refusal (cooldown, not allowed) stays inside the dialog.
 */
export function ResetPasswordLinkDialog({ user, onClose }: ResetPasswordLinkDialogProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { guiLienKetDatLaiMatKhau } = useIdentityActions();
  const [alert, setAlert] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const email = user.email ?? "—";

  const handleConfirm = async () => {
    setAlert(null);
    setSubmitting(true);
    try {
      await guiLienKetDatLaiMatKhau(user.id);
      notifyAuth(
        "success",
        vi ? "Đã gửi liên kết đặt lại mật khẩu" : "Reset link sent",
        vi ? `Liên kết đã được gửi tới ${email}.` : `The link was sent to ${email}.`,
      );
      onClose();
    } catch (cause) {
      setAlert(
        getApiErrorMessage(
          cause,
          vi ? "Không gửi được liên kết đặt lại mật khẩu." : "Could not send the reset link.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen
      variant="primary"
      icon={<KeyRound size={24} />}
      title={vi ? "Gửi liên kết đặt lại mật khẩu" : "Send password reset link"}
      message={
        vi
          ? `Gửi liên kết đặt lại mật khẩu tới ${email}? Người dùng tự đặt mật khẩu mới qua liên kết (dùng 1 lần, có thời hạn). Mật khẩu hiện tại vẫn dùng được cho tới khi họ đổi.`
          : `Send a password reset link to ${email}? The user sets a new password through the link (single use, time-limited). The current password keeps working until they change it.`
      }
      confirmLabel={vi ? "Gửi liên kết" : "Send link"}
      confirmIcon={<KeyRound size={16} />}
      isLoading={submitting}
      error={alert}
      onConfirm={() => void handleConfirm()}
      onCancel={onClose}
    />
  );
}
