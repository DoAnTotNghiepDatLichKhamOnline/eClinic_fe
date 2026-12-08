import { KeyRound, Lock, Unlock } from "lucide-react";
import type { ChiTietTaiKhoanResponse, TaiKhoanDoiTrangThai } from "@/types/auth.type";
import styles from "../AdminDashboardPage.module.css";

type AccountAction = (user: TaiKhoanDoiTrangThai) => void;

interface AccountDetailActionsProps {
  chiTiet: ChiTietTaiKhoanResponse;
  vi: boolean;
  onLock: AccountAction;
  onUnlock: AccountAction;
  onSendResetLink: AccountAction;
}

function MutedNote({ children }: { children: string }) {
  return <p className="text-xs text-slate-500">{children}</p>;
}

/**
 * Footer actions of Chi tiết tài khoản: Khóa / Mở khóa and "Gửi liên kết đặt lại mật khẩu".
 * An action the account cannot take shows a short note saying why, not a disabled button.
 */
export function AccountDetailActions({
  chiTiet,
  vi,
  onLock,
  onUnlock,
  onSendResetLink,
}: AccountDetailActionsProps) {
  if (chiTiet.vaiTro === "QUAN_TRI_VIEN") {
    return (
      <MutedNote>
        {vi
          ? "Tài khoản quản trị viên được bảo vệ: không khóa hay gửi liên kết đặt lại mật khẩu từ đây."
          : "Admin accounts are protected: they cannot be locked or sent a reset link here."}
      </MutedNote>
    );
  }

  switch (chiTiet.trangThai) {
    case "CHO_XAC_NHAN":
      return (
        <MutedNote>
          {vi
            ? "Tài khoản chưa xác thực email: chưa khóa hay đặt lại mật khẩu được."
            : "This account has not verified its email yet, so it cannot be locked or reset."}
        </MutedNote>
      );
    case "VO_HIEU_HOA":
      return (
        <button type="button" className={styles.actionBtnSuccess} onClick={() => onUnlock(chiTiet)}>
          <Unlock size={13} />
          {vi ? "Mở khóa" : "Unlock"}
        </button>
      );
    case "DA_KICH_HOAT":
      return (
        <>
          <button type="button" className={styles.actionBtnDanger} onClick={() => onLock(chiTiet)}>
            <Lock size={13} />
            {vi ? "Khóa" : "Lock"}
          </button>
          {chiTiet.email ? (
            <button
              type="button"
              className={styles.actionBtnOutline}
              onClick={() => onSendResetLink(chiTiet)}
            >
              <KeyRound size={13} />
              {vi ? "Gửi liên kết đặt lại mật khẩu" : "Send reset link"}
            </button>
          ) : (
            <MutedNote>
              {vi
                ? "Không có email nên không gửi được liên kết đặt lại mật khẩu."
                : "No email address, so no reset link can be sent."}
            </MutedNote>
          )}
        </>
      );
    default:
      return null;
  }
}
