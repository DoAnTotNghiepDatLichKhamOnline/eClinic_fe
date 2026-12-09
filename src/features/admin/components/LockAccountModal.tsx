import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/shared/context/LanguageContext";
import { AlertTriangle, Lock, X, Loader2 } from "lucide-react";
import { useIdentityActions } from "@/hooks/useIdentity";
import { getApiErrorMessage } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";
import type { TaiKhoanDoiTrangThai } from "@/types/auth.type";

interface LockAccountModalProps {
  user: TaiKhoanDoiTrangThai;
  onClose: () => void;
}

/** Asks for a reason and locks the account. A BE refusal stays inside the modal. */
export function LockAccountModal({ user, onClose }: LockAccountModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { capNhatTrangThaiTaiKhoan } = useIdentityActions();
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [alert, setAlert] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError(vi ? "Vui lòng nhập lý do khóa." : "Please enter a lock reason.");
      reasonRef.current?.focus();
      return;
    }
    if (reason.length > 500) {
      setError(vi ? "Lý do không được vượt quá 500 ký tự." : "Reason cannot exceed 500 characters.");
      reasonRef.current?.focus();
      return;
    }
    setError("");
    setAlert(null);
    setSubmitting(true);
    try {
      await capNhatTrangThaiTaiKhoan({
        id: user.id,
        data: { trangThai: "VO_HIEU_HOA", lyDo: reason.trim() },
      });
      notifyAuth(
        "success",
        vi ? "Đã khóa tài khoản" : "Account locked",
        vi
          ? `Tài khoản "${user.hoTen}" đã bị khóa và đăng xuất khỏi mọi thiết bị.`
          : `Account "${user.hoTen}" is locked and signed out of every device.`,
      );
      onClose();
    } catch (cause) {
      setAlert(getApiErrorMessage(cause, vi ? "Không thể khóa tài khoản." : "Could not lock the account."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={vi ? "Khóa tài khoản" : "Lock account"}
        className="w-full max-w-xl rounded-t-2xl sm:rounded-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl max-h-[100dvh] overflow-y-auto overscroll-contain sm:max-h-[90vh]"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5 text-rose-600">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-rose-50 text-rose-600">
              <Lock size={18} />
            </div>
            <h2 className="text-base font-bold text-slate-800">
              {vi ? "Khóa tài khoản" : "Lock account"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={vi ? "Đóng" : "Close"}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 transition"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 border border-slate-100">
            <p>
              {vi ? "Tài khoản ảnh hưởng:" : "Target account:"}{" "}
              <strong className="text-slate-800">{user.hoTen}</strong> ({user.email ?? user.soDienThoai ?? "—"})
            </p>
            <p className="mt-1 text-slate-500">
              {vi
                ? "Người dùng bị đăng xuất khỏi mọi thiết bị, không đăng nhập được cho tới khi được mở khóa, và nhận email kèm lý do."
                : "The user is signed out of every device, cannot sign in until unlocked, and gets an email with the reason."}
            </p>
          </div>

          {user.vaiTro === "BAC_SI" && (
            <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p>
                  {vi
                    ? "Khóa chỉ chặn đăng nhập. Bác sĩ vẫn hiển thị công khai và bệnh nhân vẫn đặt lịch được. Nếu bác sĩ còn lịch hẹn đã xác nhận, hệ thống sẽ từ chối khóa. Để ngừng hẳn (hủy ca, chuyển lịch hẹn sang cần đổi lịch, ẩn khỏi trang công khai), dùng Quản lý bác sĩ → \"Ngừng công tác\"."
                    : "Locking only blocks sign-in. The doctor stays public and patients can still book. If the doctor still has confirmed appointments, the lock is refused. To stop the doctor fully (cancel shifts, move appointments to needs-rescheduling, hide from public pages), use Doctor management → \"Deactivate\"."}
                </p>
                {/* Closing first matters: both admin routes render AdminDashboardPage at the same position, so its state survives the navigation. */}
                <Link
                  to={`/admin/doctors?q=${encodeURIComponent(user.email ?? user.hoTen)}`}
                  onClick={onClose}
                  className="mt-1.5 inline-block font-semibold text-amber-900 underline hover:text-amber-950"
                >
                  {vi ? "Mở Quản lý bác sĩ" : "Open Doctor management"}
                </Link>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="lock-account-reason" className="block text-xs font-semibold text-slate-700 mb-1.5">
              {vi ? "Lý do khóa (tối đa 500 ký tự)" : "Lock reason (up to 500 characters)"}{" "}
              <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="lock-account-reason"
              ref={reasonRef}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError("");
                if (alert) setAlert(null);
              }}
              rows={3}
              maxLength={500}
              placeholder={
                vi
                  ? "Ví dụ: Vi phạm quy định sử dụng, tài khoản trùng lặp..."
                  : "E.g.: Violation of terms, duplicate account..."
              }
              className="w-full p-3 text-xs placeholder:text-slate-400"
              disabled={submitting}
            />
            <div className="flex justify-between items-center mt-1 text-[11px] text-slate-400">
              <span>{error && <span className="text-rose-600">{error}</span>}</span>
              <span>{reason.length}/500</span>
            </div>
          </div>

          {alert && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {alert}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              {vi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 transition"
            >
              {submitting && <Loader2 size={13} className="animate-spin" />}
              {vi ? "Khóa tài khoản" : "Lock account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
