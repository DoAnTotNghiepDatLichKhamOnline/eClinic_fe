import { useState } from "react";
import { Unlock } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { useIdentityActions } from "@/hooks/useIdentity";
import { getApiErrorMessage } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";
import type { TaiKhoanDoiTrangThai } from "@/types/auth.type";

interface UnlockAccountDialogProps {
  user: TaiKhoanDoiTrangThai;
  onClose: () => void;
}

/** Confirms and unlocks a locked account. A BE refusal stays inside the dialog. */
export function UnlockAccountDialog({ user, onClose }: UnlockAccountDialogProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { capNhatTrangThaiTaiKhoan } = useIdentityActions();
  const [alert, setAlert] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const contact = user.email ?? user.soDienThoai ?? "—";

  const handleConfirm = async () => {
    setAlert(null);
    setSubmitting(true);
    try {
      await capNhatTrangThaiTaiKhoan({ id: user.id, data: { trangThai: "DA_KICH_HOAT" } });
      notifyAuth(
        "success",
        vi ? "Đã mở khóa tài khoản" : "Account unlocked",
        vi
          ? `Tài khoản "${user.hoTen}" đã được mở khóa.`
          : `Account "${user.hoTen}" is unlocked.`,
      );
      onClose();
    } catch (cause) {
      setAlert(getApiErrorMessage(cause, vi ? "Không thể mở khóa tài khoản." : "Could not unlock the account."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen
      variant="primary"
      title={vi ? "Mở khóa tài khoản" : "Unlock account"}
      message={
        vi
          ? `Mở khóa tài khoản "${user.hoTen}" (${contact})? Người dùng đăng nhập lại được và nhận email thông báo.`
          : `Unlock account "${user.hoTen}" (${contact})? The user can sign in again and gets an email.`
      }
      confirmLabel={vi ? "Mở khóa" : "Unlock"}
      confirmIcon={<Unlock size={16} />}
      isLoading={submitting}
      error={alert}
      onConfirm={() => void handleConfirm()}
      onCancel={onClose}
    />
  );
}
