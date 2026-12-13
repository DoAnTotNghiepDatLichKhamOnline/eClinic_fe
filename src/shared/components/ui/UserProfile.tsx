import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  ChevronDown,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Phone,
  ShieldAlert,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { useAuth } from "@/shared/context/AuthContext";
import { notifyAuth } from "@/utils/authNotification";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { cx } from "@/utils/cx";
import styles from "./UserProfile.module.css";

interface UserProfileProps {
  className?: string;
  /** Avatar-only trigger at every width. */
  compact?: boolean;
}

export function UserProfile({ className, compact = false }: UserProfileProps) {
  const { lang } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatarUrl]);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  if (!user) return null;

  const currentRole = user.role || "patient";

  const roleLabel =
    currentRole === "doctor"
      ? lang === "vi"
        ? "Bác sĩ"
        : "Doctor"
      : currentRole === "admin"
        ? lang === "vi"
          ? "Quản trị viên"
          : "Administrator"
        : lang === "vi"
          ? "Bệnh nhân"
          : "Patient";
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const closeMenu = () => setOpen(false);

  const handleLogout = () => {
    setLogoutConfirmOpen(true);
    setOpen(false);
  };

  const confirmLogout = () => {
    setLogoutConfirmOpen(false);
    logout();
    notifyAuth(
      "info",
      lang === "vi" ? "Đã đăng xuất" : "Signed out",
      lang === "vi"
        ? "Bạn đã đăng xuất khỏi eClinic."
        : "You have signed out of eClinic.",
    );
    navigate("/home");
  };

  return (
    <div ref={wrapperRef} className={cx(styles.wrapper, compact && styles.compact, className)}>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={
          lang === "vi" ? `Tài khoản ${user.name}` : `${user.name} account`
        }
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.avatar}>
          {user.avatarUrl && !avatarFailed ? (
            <img
              src={user.avatarUrl}
              alt=""
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            initials || <UserRound size={18} />
          )}
        </span>
        <span className={styles.triggerName}>{user.name}</span>
        <ChevronDown
          className={cx(styles.caret, open && styles.caretOpen)}
          aria-hidden="true"
          size={15}
        />
      </button>

      {open && (
        <section
          className={styles.menu}
          aria-label={lang === "vi" ? "Menu tài khoản" : "Account menu"}
        >
          <div className={styles.identity}>
            <span className={styles.identityName}>{user.name}</span>
            <span className={styles.roleBadge}>{roleLabel}</span>
            {user.email && (
              <span className={styles.identityContact}>
                <Mail size={14} aria-hidden="true" />
                {user.email}
              </span>
            )}
          </div>

          {currentRole === "patient" && (
            <nav
              className={styles.links}
              aria-label={
                lang === "vi" ? "Liên kết bệnh nhân" : "Patient links"
              }
            >
              <Link
                to="/patient/my-appointments"
                className={styles.item}
                onClick={closeMenu}
              >
                <CalendarDays aria-hidden="true" />
                <span className={styles.itemTextBlock}>
                  <span className={styles.itemTitle}>
                    {lang === "vi" ? "Lịch hẹn của tôi" : "My Appointments"}
                  </span>
                  <span className={styles.itemDesc}>
                    {lang === "vi"
                      ? "Lịch sắp tới & lịch sử đã khám"
                      : "Upcoming & past appointments"}
                  </span>
                </span>
              </Link>
              <Link
                to="/patient/patient-profile"
                className={styles.item}
                onClick={closeMenu}
              >
                <UserRound aria-hidden="true" />
                <span className={styles.itemTextBlock}>
                  <span className={styles.itemTitle}>
                    {lang === "vi" ? "Hồ sơ & tài khoản" : "Profile & account"}
                  </span>
                  <span className={styles.itemDesc}>
                    {lang === "vi"
                      ? "Đăng nhập, mật khẩu, CCCD, BHYT, tiền sử bệnh"
                      : "Sign-in, password, ID, insurance, history"}
                  </span>
                </span>
              </Link>
              <Link
                to="/patient/my-record"
                className={styles.item}
                onClick={closeMenu}
              >
                <FileText aria-hidden="true" />
                <span className={styles.itemTextBlock}>
                  <span className={styles.itemTitle}>
                    {lang === "vi" ? "Hồ sơ người bệnh của tôi" : "My patient record"}
                  </span>
                  <span className={styles.itemDesc}>
                    {lang === "vi"
                      ? "Mọi lượt khám, đơn thuốc, kết quả"
                      : "All visits, prescriptions, results"}
                  </span>
                </span>
              </Link>
              <div className={styles.divider} />
              <Link
                to="/patient/sessions"
                className={styles.item}
                onClick={closeMenu}
              >
                <ShieldAlert aria-hidden="true" />
                <span className={styles.itemTextBlock}>
                  <span className={styles.itemTitle}>
                    {lang === "vi" ? "Thiết bị đăng nhập" : "Login Devices"}
                  </span>
                  <span className={styles.itemDesc}>
                    {lang === "vi"
                      ? "Xem & đăng xuất các phiên khác"
                      : "View & sign out other sessions"}
                  </span>
                </span>
              </Link>
            </nav>
          )}

          {currentRole === "doctor" && (
            <>
              <nav
                className={styles.links}
                aria-label={
                  lang === "vi" ? "Liên kết bác sĩ" : "Doctor links"
                }
              >
                <Link
                  to="/doctor/dashboard"
                  className={styles.item}
                  onClick={closeMenu}
                >
                  <Stethoscope aria-hidden="true" />
                  <span className={styles.itemTextBlock}>
                    <span className={styles.itemTitle}>
                      {lang === "vi" ? "Bàn làm việc Bác sĩ" : "Doctor Workspace"}
                    </span>
                    <span className={styles.itemDesc}>
                      {lang === "vi"
                        ? "Hàng đợi khám & lịch làm việc"
                        : "Consultation queue & schedule"}
                    </span>
                  </span>
                </Link>
              </nav>
              <div className={styles.divider} />
              <div className={styles.profileDetails}>
                {user.phone && (
                  <div>
                    <span>{lang === "vi" ? "Điện thoại" : "Phone"}</span>
                    <strong>
                      <Phone size={13} aria-hidden="true" />
                      {user.phone}
                    </strong>
                  </div>
                )}
                <div>
                  <span>{lang === "vi" ? "Chuyên khoa" : "Specialty"}</span>
                  <strong>
                    {user.specialty ||
                      (lang === "vi" ? "Đa khoa" : "General")}
                  </strong>
                </div>
                <div>
                  <span>{lang === "vi" ? "Học vị" : "Degree"}</span>
                  <strong>
                    {user.degree ||
                      (lang === "vi" ? "Bác sĩ" : "Doctor")}
                  </strong>
                </div>
                <div>
                  <span>{lang === "vi" ? "Trình độ" : "Qualification"}</span>
                  <strong>
                    {lang === "vi" ? "Bác sĩ chuyên khoa" : "Specialist Doctor"}
                  </strong>
                </div>
                <div>
                  <span>{lang === "vi" ? "Phòng khám" : "Clinic"}</span>
                  <strong>
                    {user.clinic ||
                      (lang === "vi" ? "Phòng khám eClinic" : "eClinic Center")}
                  </strong>
                </div>
                <button
                  type="button"
                  className={styles.item}
                  onClick={() => {
                    closeMenu();
                    notifyAuth(
                      "info",
                      lang === "vi" ? "Đổi mật khẩu" : "Change password",
                      lang === "vi"
                        ? "Vui lòng liên hệ quản trị viên để cập nhật mật khẩu."
                        : "Contact your administrator to update your password.",
                    );
                  }}
                >
                  <KeyRound aria-hidden="true" />
                  {lang === "vi" ? "Đổi mật khẩu" : "Change password"}
                </button>
              </div>
            </>
          )}

          {currentRole === "admin" && (
            <nav
              className={styles.links}
              aria-label={
                lang === "vi" ? "Liên kết quản trị" : "Admin links"
              }
            >
              <Link
                to="/admin/dashboard"
                className={styles.item}
                onClick={closeMenu}
              >
                <LayoutDashboard aria-hidden="true" />
                <span className={styles.itemTextBlock}>
                  <span className={styles.itemTitle}>
                    {lang === "vi" ? "Trang Quản trị Admin" : "Admin Dashboard"}
                  </span>
                  <span className={styles.itemDesc}>
                    {lang === "vi"
                      ? "Quản lý lịch, danh mục & tài khoản"
                      : "Manage schedules, catalogs & accounts"}
                  </span>
                </span>
              </Link>
            </nav>
          )}

          <div className={styles.divider} />
          <button
            type="button"
            className={cx(styles.item, styles.logout)}
            onClick={handleLogout}
          >
            <LogOut aria-hidden="true" />
            {lang === "vi" ? "Đăng xuất" : "Log out"}
          </button>
        </section>
      )}
      <ConfirmDialog
        isOpen={logoutConfirmOpen}
        variant="logout"
        title={lang === "vi" ? "Xác nhận đăng xuất" : "Confirm sign out"}
        message={
          lang === "vi"
            ? "Bạn có chắc chắn muốn đăng xuất khỏi eClinic không?"
            : "Are you sure you want to sign out of eClinic?"
        }
        confirmLabel={lang === "vi" ? "Đăng xuất" : "Sign out"}
        cancelLabel={lang === "vi" ? "Hủy" : "Cancel"}
        onConfirm={confirmLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </div>
  );
}
