import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Loader2, UserPlus, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { Pagination } from "@/shared/components/ui/Pagination";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { notifyAuth } from "@/utils/authNotification";
import {
  useDanhSachTaiKhoanQuanTri,
  useIdentityActions,
} from "@/hooks/useIdentity";
import type {
  TieuChiSapXepTaiKhoan,
  TrangThaiTaiKhoan,
  VaiTro,
  TaiKhoanQuanTriResponse,
  TaiKhoanDoiTrangThai,
} from "@/types/auth.type";
import { AccountDetailModal } from "./components/AccountDetailModal";
import { AccountTableRow } from "./components/AccountTableRow";
import { LockAccountModal } from "./components/LockAccountModal";
import { UnlockAccountDialog } from "./components/UnlockAccountDialog";
import { ResetPasswordLinkDialog } from "./components/ResetPasswordLinkDialog";
import { ACCOUNT_PAGE_SIZE } from "./adminSectionQueries";
import styles from "./AdminDashboardPage.module.css";

type AccountSortField = "id" | "hoTen" | "email" | "soDienThoai";

const SORT_PARAM: Record<AccountSortField, TieuChiSapXepTaiKhoan> = {
  id: "ID",
  hoTen: "HO_TEN",
  email: "EMAIL",
  soDienThoai: "SO_DIEN_THOAI",
};

/** Quản lý tài khoản: danh sách tìm / lọc / sắp xếp trên server, Chi tiết, Khóa / Mở khóa, xóa tài khoản đang chờ. */
export function AdminAccountPanel() {
  const { lang } = useLanguage();
  const vi = lang === "vi";

  // State tìm kiếm & lọc tài khoản người dùng
  const [userSearch, setUserSearch] = useState("");
  const [debouncedUserSearch, setDebouncedUserSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(0);
  // null là thứ tự mặc định của server: mới tạo đứng trước, không cột nào được đánh dấu
  const [sort, setSort] = useState<{
    field: AccountSortField;
    direction: "asc" | "desc";
  } | null>(null);
  const [viewingAccountUserId, setViewingAccountUserId] = useState<
    number | null
  >(null);
  const [lockingUser, setLockingUser] =
    useState<TaiKhoanDoiTrangThai | null>(null);
  const [unlockingUser, setUnlockingUser] =
    useState<TaiKhoanDoiTrangThai | null>(null);
  const [resettingUser, setResettingUser] =
    useState<TaiKhoanDoiTrangThai | null>(null);
  const [deletingPendingUser, setDeletingPendingUser] =
    useState<TaiKhoanQuanTriResponse | null>(null);
  const [isDeletingPending, setIsDeletingPending] = useState(false);

  // Debounce search 400ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedUserSearch(userSearch.trim());
      setCurrentPage(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [userSearch]);

  // Lấy danh sách người dùng cho Quản trị viên
  const {
    danhSach: danhSachTaiKhoan,
    tongSoPhanTu,
    tongSoTrang,
    isLoading: isLoadingUsers,
    isError,
    isFetching,
    isPlaceholderData,
    refetch,
  } = useDanhSachTaiKhoanQuanTri({
    tuKhoa: debouncedUserSearch || undefined,
    vaiTro: roleFilter !== "ALL" ? (roleFilter as VaiTro) : undefined,
    trangThai:
      statusFilter !== "ALL" ? (statusFilter as TrangThaiTaiKhoan) : undefined,
    sapXep: sort ? SORT_PARAM[sort.field] : undefined,
    chieu: sort ? (sort.direction === "asc" ? "ASC" : "DESC") : undefined,
    trang: currentPage,
    kichThuoc: ACCOUNT_PAGE_SIZE,
  });

  const { xoaTaiKhoan } = useIdentityActions();

  const hasFilters =
    debouncedUserSearch !== "" || roleFilter !== "ALL" || statusFilter !== "ALL";

  const clearFilters = () => {
    setUserSearch("");
    setDebouncedUserSearch("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
    setCurrentPage(0);
  };

  // Cột mới bắt đầu tăng dần, bấm lại cùng cột thì đảo chiều
  const handleSort = (field: AccountSortField) => {
    setSort((prev) =>
      prev?.field === field
        ? { field, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { field, direction: "asc" },
    );
    setCurrentPage(0);
  };

  const ariaSort = (field: AccountSortField) =>
    sort?.field === field
      ? sort.direction === "asc"
        ? "ascending"
        : "descending"
      : undefined;

  const renderSortIndicator = (field: AccountSortField) => {
    if (sort?.field !== field) {
      return (
        <ArrowUpDown
          size={13}
          className="text-slate-400 opacity-60 group-hover:opacity-100"
        />
      );
    }
    return sort.direction === "asc" ? (
      <ArrowUp size={13} className="text-teal-700" />
    ) : (
      <ArrowDown size={13} className="text-teal-700" />
    );
  };

  // Khóa / Mở khóa: chỉ chọn tài khoản; LockAccountModal và UnlockAccountDialog tự gọi API và hiện lỗi bên trong
  const handleToggleStatus = (user: TaiKhoanQuanTriResponse) => {
    if (user.vaiTro === "QUAN_TRI_VIEN" || user.trangThai === "CHO_XAC_NHAN")
      return;
    if (user.trangThai === "DA_KICH_HOAT") {
      setLockingUser(user);
    } else {
      setUnlockingUser(user);
    }
  };

  const handleDeletePendingAccount = (user: TaiKhoanQuanTriResponse) => {
    if (user.trangThai !== "CHO_XAC_NHAN") return;
    setDeletingPendingUser(user);
  };

  const handleConfirmDeletePending = async () => {
    if (!deletingPendingUser) return;
    try {
      setIsDeletingPending(true);
      await xoaTaiKhoan(deletingPendingUser.id);
      notifyAuth(
        "success",
        vi ? "Xóa tài khoản thành công" : "Deleted successfully",
        vi
          ? `Đã xóa tài khoản đang chờ "${deletingPendingUser.email ?? deletingPendingUser.soDienThoai ?? "—"}".`
          : `Pending account "${deletingPendingUser.email ?? deletingPendingUser.soDienThoai ?? "—"}" has been deleted.`,
      );
      setDeletingPendingUser(null);
    } catch (error: any) {
      notifyAuth(
        "error",
        vi ? "Xóa tài khoản thất bại" : "Deletion failed",
        error?.response?.data?.thongDiep ||
          (vi ? "Không thể xóa tài khoản." : "Could not delete account."),
      );
    } finally {
      setIsDeletingPending(false);
    }
  };

  const renderSortableHeader = (field: AccountSortField, label: string) => (
    <th aria-sort={ariaSort(field)}>
      <button
        type="button"
        onClick={() => handleSort(field)}
        className="group inline-flex items-center gap-1.5 font-bold hover:text-teal-800 transition-colors"
      >
        <span>{label}</span>
        {renderSortIndicator(field)}
      </button>
    </th>
  );

  return (
    <>
      <div className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>
            {vi ? "Quản lý tài khoản người dùng" : "User Account Directory"}
          </h2>
          <div className="flex items-center gap-3">
            <span className={styles.statLabel}>
              {vi
                ? `Tổng số: ${tongSoPhanTu} tài khoản`
                : `Total: ${tongSoPhanTu} accounts`}
            </span>
            <Link
              to="/admin/doctors?add=1"
              className={styles.actionBtnPrimary}
              title={
                vi
                  ? "Tài khoản bác sĩ được tạo trong Quản lý bác sĩ"
                  : "Doctor accounts are created in Doctor management"
              }
            >
              <UserPlus size={14} />
              {vi ? "Thêm bác sĩ" : "Add Doctor"}
            </Link>
          </div>
        </div>

        {/* Thanh lọc và tìm kiếm */}
        <div className={styles.filterBar}>
          <input
            type="text"
            className={styles.searchInput}
            placeholder={
              vi
                ? "Tìm theo họ tên, email, số điện thoại..."
                : "Search by name, email, phone..."
            }
            value={userSearch}
            onChange={(e) => {
              setUserSearch(e.target.value);
              setCurrentPage(0);
            }}
          />

          <select
            className={styles.filterSelect}
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setCurrentPage(0);
            }}
          >
            <option value="ALL">{vi ? "Tất cả vai trò" : "All Roles"}</option>
            <option value="BENH_NHAN">{vi ? "Bệnh nhân" : "Patient"}</option>
            <option value="BAC_SI">{vi ? "Bác sĩ" : "Doctor"}</option>
            <option value="QUAN_TRI_VIEN">
              {vi ? "Quản trị viên" : "Admin"}
            </option>
          </select>

          <select
            className={styles.filterSelect}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(0);
            }}
          >
            <option value="ALL">
              {vi ? "Tất cả trạng thái" : "All Statuses"}
            </option>
            <option value="DA_KICH_HOAT">{vi ? "Đã kích hoạt" : "Active"}</option>
            <option value="CHO_XAC_NHAN">{vi ? "Chờ xác nhận" : "Pending"}</option>
            <option value="VO_HIEU_HOA">{vi ? "Đã khóa" : "Locked"}</option>
          </select>
        </div>

        {/* Danh sách bảng */}
        <div
          className={`${styles.tableScroll} transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}
        >
          <table className={styles.adminTable}>
            <thead>
              <tr>
                {renderSortableHeader("id", "ID")}
                {renderSortableHeader("hoTen", vi ? "Người dùng" : "User")}
                {renderSortableHeader("email", "Email")}
                {renderSortableHeader(
                  "soDienThoai",
                  vi ? "Số điện thoại" : "Phone",
                )}
                <th>{vi ? "Vai trò" : "Role"}</th>
                <th>{vi ? "Trạng thái" : "Status"}</th>
                <th>{vi ? "Thao tác" : "Action"}</th>
              </tr>
            </thead>
            <tbody>
              {isLoadingUsers ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "36px" }}>
                    <Loader2
                      size={24}
                      className="animate-spin"
                      style={{ margin: "0 auto 8px" }}
                    />
                    <div>{vi ? "Đang tải dữ liệu..." : "Loading users..."}</div>
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "36px" }}>
                    <div className="flex flex-col items-center gap-3">
                      <span>
                        {vi
                          ? "Không tải được danh sách tài khoản."
                          : "Could not load accounts."}
                      </span>
                      <button
                        type="button"
                        className={styles.actionBtnOutline}
                        disabled={isFetching}
                        onClick={() => void refetch()}
                      >
                        {isFetching && <Loader2 size={13} className="animate-spin" />}
                        {vi ? "Thử lại" : "Retry"}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : danhSachTaiKhoan.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "36px" }}>
                    {hasFilters ? (
                      <div className="flex flex-col items-center gap-3">
                        <span>
                          {vi
                            ? "Không có tài khoản nào khớp với bộ lọc hiện tại."
                            : "No accounts match the current filters."}
                        </span>
                        <button
                          type="button"
                          className={styles.actionBtnOutline}
                          onClick={clearFilters}
                        >
                          {vi ? "Xóa bộ lọc" : "Clear filters"}
                        </button>
                      </div>
                    ) : vi ? (
                      "Chưa có tài khoản nào."
                    ) : (
                      "No accounts yet."
                    )}
                  </td>
                </tr>
              ) : (
                danhSachTaiKhoan.map((u) => (
                  <AccountTableRow
                    key={u.id}
                    user={u}
                    vi={vi}
                    onView={() => setViewingAccountUserId(u.id)}
                    onToggleStatus={() => handleToggleStatus(u)}
                    onDeletePending={() => handleDeletePendingAccount(u)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        <Pagination
          currentPage={currentPage}
          totalPages={tongSoTrang}
          totalElements={tongSoPhanTu}
          pageSize={ACCOUNT_PAGE_SIZE}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Modal chi tiết tài khoản */}
      {viewingAccountUserId !== null && (
        <AccountDetailModal
          userId={viewingAccountUserId}
          onClose={() => setViewingAccountUserId(null)}
          onLock={setLockingUser}
          onUnlock={setUnlockingUser}
          onSendResetLink={setResettingUser}
        />
      )}

      {/* Khóa / Mở khóa / gửi liên kết đặt lại mật khẩu: phải mount sau AccountDetailModal để nằm trên nó (cùng z-50) */}
      {lockingUser && (
        <LockAccountModal user={lockingUser} onClose={() => setLockingUser(null)} />
      )}
      {unlockingUser && (
        <UnlockAccountDialog
          user={unlockingUser}
          onClose={() => setUnlockingUser(null)}
        />
      )}
      {resettingUser && (
        <ResetPasswordLinkDialog
          user={resettingUser}
          onClose={() => setResettingUser(null)}
        />
      )}

      {/* Confirm dialog xóa tài khoản đang chờ */}
      <ConfirmDialog
        isOpen={deletingPendingUser !== null}
        title={vi ? "Xóa tài khoản đang chờ" : "Delete Pending Account"}
        message={
          deletingPendingUser
            ? vi
              ? `Bạn có chắc chắn muốn xóa tài khoản đang chờ của "${deletingPendingUser.email ?? deletingPendingUser.soDienThoai ?? "—"}"? Thao tác này không thể hoàn tác.`
              : `Are you sure you want to delete pending account "${deletingPendingUser.email ?? deletingPendingUser.soDienThoai ?? "—"}"? This action cannot be undone.`
            : ""
        }
        confirmLabel={vi ? "Xóa tài khoản" : "Delete Account"}
        cancelLabel={vi ? "Hủy" : "Cancel"}
        variant="danger"
        isLoading={isDeletingPending}
        onConfirm={handleConfirmDeletePending}
        onCancel={() => setDeletingPendingUser(null)}
      />
    </>
  );
}
