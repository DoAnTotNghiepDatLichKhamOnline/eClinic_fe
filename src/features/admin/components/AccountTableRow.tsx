import {
  CircleCheck,
  Lock,
  Unlock,
  AlertCircle,
  User,
  Trash2,
  Eye,
} from "lucide-react";
import type {
  TrangThaiTaiKhoan,
  VaiTro,
  TaiKhoanQuanTriResponse,
} from "@/types/auth.type";
import { ACCOUNT_STATUS_LABELS, ROLE_LABELS } from "@/features/admin/accountLabels";
import styles from "../AdminDashboardPage.module.css";

const statusLabel = (status: TrangThaiTaiKhoan, vi: boolean) =>
  vi ? ACCOUNT_STATUS_LABELS[status].vi : ACCOUNT_STATUS_LABELS[status].en;

const renderStatusBadge = (status: TrangThaiTaiKhoan, vi: boolean) => {
  switch (status) {
    case "DA_KICH_HOAT":
      return (
        <span className={`${styles.badge} ${styles.badgeActive}`}>
          <CircleCheck aria-hidden="true" size={14} />
          {statusLabel("DA_KICH_HOAT", vi)}
        </span>
      );
    case "CHO_XAC_NHAN":
      return (
        <span className={`${styles.badge} ${styles.badgeWarning}`}>
          <AlertCircle aria-hidden="true" size={14} />
          {statusLabel("CHO_XAC_NHAN", vi)}
        </span>
      );
    case "VO_HIEU_HOA":
      return (
        <span className={`${styles.badge} ${styles.badgeMuted}`}>
          <Lock aria-hidden="true" size={14} />
          {statusLabel("VO_HIEU_HOA", vi)}
        </span>
      );
    default:
      return <span className={styles.badge}>{status}</span>;
  }
};

const renderRoleLabel = (role: VaiTro, vi: boolean) => {
  const label = ROLE_LABELS[role];
  // Vai trò lạ từ BE: hiện nguyên giá trị
  if (!label) return role;
  return vi ? label.vi : label.en;
};

/** 1 dòng của bảng Quản lý tài khoản: Chi tiết, Khóa / Mở khóa (trừ quản trị viên), Xóa (chỉ tài khoản đang chờ). */
export function AccountTableRow({
  user: u,
  vi,
  onView,
  onToggleStatus,
  onDeletePending,
}: {
  user: TaiKhoanQuanTriResponse;
  vi: boolean;
  onView: () => void;
  onToggleStatus: () => void;
  onDeletePending: () => void;
}) {
  const isHoatDong = u.trangThai === "DA_KICH_HOAT";
  return (
    <tr>
      <td>
        <strong>#{u.id}</strong>
      </td>
      <td>
        <div className={styles.userCell}>
          <div className={styles.userAvatar}>
            {u.anhDaiDien ? (
              <img
                src={u.anhDaiDien}
                alt=""
                onError={(e) => {
                  (e.target as HTMLElement).style.display = "none";
                }}
              />
            ) : (
              (u.hoTen || "U")
                .trim()
                .split(/\s+/)
                .slice(-1)[0]?.[0]
                ?.toUpperCase() || <User size={16} />
            )}
          </div>
          <div>
            <strong>{u.hoTen}</strong>
          </div>
        </div>
      </td>
      <td>{u.email ?? "—"}</td>
      <td>{u.soDienThoai || "—"}</td>
      <td>
        <span style={{ fontWeight: 600 }}>{renderRoleLabel(u.vaiTro, vi)}</span>
      </td>
      <td>{renderStatusBadge(u.trangThai, vi)}</td>
      <td>
        <div
          style={{
            display: "flex",
            gap: "6px",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            className={styles.actionBtnOutline}
            onClick={onView}
            title={vi ? "Xem chi tiết tài khoản" : "View account details"}
          >
            <Eye size={13} />
            {vi ? "Chi tiết" : "Detail"}
          </button>
          {u.trangThai === "CHO_XAC_NHAN" ? (
            <button
              type="button"
              className={styles.actionBtnDanger}
              onClick={onDeletePending}
            >
              <Trash2 size={13} />
              {vi ? "Xóa" : "Delete"}
            </button>
          ) : (
            u.vaiTro !== "QUAN_TRI_VIEN" && (
              <button
                type="button"
                className={
                  isHoatDong ? styles.actionBtnDanger : styles.actionBtnSuccess
                }
                onClick={onToggleStatus}
              >
                {isHoatDong ? <Lock size={13} /> : <Unlock size={13} />}
                {isHoatDong
                  ? vi
                    ? "Khóa"
                    : "Lock"
                  : vi
                    ? "Mở khóa"
                    : "Unlock"}
              </button>
            )
          )}
        </div>
      </td>
    </tr>
  );
}
