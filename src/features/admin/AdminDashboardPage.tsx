import { type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  House,
  Menu,
  Stethoscope,
  UsersRound,
  Building2,
  Pill,
  BookOpen,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { UserProfile } from "@/shared/components/ui/UserProfile";
import { LanguageToggle } from "@/features/landing/components/header/LanguageToggle";
import { specialtyService } from "@/services/catalog/specialtyService";
import { clinicService } from "@/services/catalog/clinicService";
import { medicineService } from "@/services/catalog/medicineService";
import { AdminSidebar } from "./AdminSidebar";
import type { AdminSection } from "./AdminSidebar";
import { AdminNotificationCenter } from "./AdminNotificationCenter";
import { AdminAnalyticsCharts } from "./components/AdminAnalyticsCharts";
import { useCollapsibleSidebar } from "@/hooks/useCollapsibleSidebar";
import { useSidebarDrawer } from "@/hooks/useSidebarDrawer";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import styles from "./AdminDashboardPage.module.css";
import { adminBookingService } from "@/services/booking/adminBookingService";
import { AdminOperationsPanel } from "./AdminOperationsPanel";
import { AdminDoctorPanel } from "./AdminDoctorPanel";
import { AdminAccountPanel } from "./AdminAccountPanel";

const sectionLabels: Record<AdminSection, { en: string; vi: string }> = {
  dashboard: { en: "Dashboard", vi: "Bảng điều khiển" },
  schedule: { en: "Work Schedule Management", vi: "Quản lý lịch làm việc" },
  catalog: { en: "Medical Catalog", vi: "Danh mục y tế" },
  doctors: { en: "Doctor Management", vi: "Quản lý bác sĩ" },
  patients: { en: "Patient Management", vi: "Quản lý bệnh nhân" },
  accounts: { en: "Account Management", vi: "Quản lý tài khoản" },
};

const sectionPaths: Record<AdminSection, string> = {
  dashboard: "dashboard",
  schedule: "schedule-management",
  catalog: "medical-catalog",
  doctors: "doctors",
  patients: "patients",
  accounts: "accounts",
};

export function AdminDashboardPage({
  activeSection,
  children,
}: {
  activeSection: AdminSection;
  /** Replaces the section's operations panel, e.g. the patient visit detail page. */
  children?: ReactNode;
}) {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const vi = lang === "vi";

  const { isCollapsed: isSidebarCollapsed, toggle: handleToggleSidebarCollapse } =
    useCollapsibleSidebar("admin_sidebar", "(max-width: 1200px)");
  const drawer = useSidebarDrawer();
  const isCompactTopBar = useMediaQuery("(max-width: 1024px)");
  const { data: summaryResponse, isLoading: isLoadingSummary } = useQuery({
    queryKey: ["booking", "admin-summary"],
    queryFn: () => adminBookingService.getTongQuanQuanTri(),
    enabled: activeSection === "dashboard",
  });
  const summary = summaryResponse?.duLieu;

  const { data: specialtiesRes, isLoading: isLoadingSpecialties } = useQuery({
    queryKey: ["catalog", "admin-specialties-count"],
    queryFn: () =>
      specialtyService.getDanhSachChuyenKhoaQuanTri({ trang: 0, kichThuoc: 1 }),
    enabled: activeSection === "dashboard",
  });
  const { data: clinicsRes, isLoading: isLoadingClinics } = useQuery({
    queryKey: ["catalog", "admin-clinics-count"],
    queryFn: () =>
      clinicService.getDanhSachPhongKhamQuanTri({ trang: 0, kichThuoc: 1 }),
    enabled: activeSection === "dashboard",
  });
  const { data: medicinesRes, isLoading: isLoadingMedicines } = useQuery({
    queryKey: ["catalog", "admin-medicines-count"],
    queryFn: () =>
      medicineService.getDanhSachThuocQuanTri({ trang: 0, kichThuoc: 1 }),
    enabled: activeSection === "dashboard",
  });

  const totalSpecialties = specialtiesRes?.duLieu?.tongSoPhanTu ?? 0;
  const totalClinics = clinicsRes?.duLieu?.tongSoPhanTu ?? 0;
  const totalMedicines = medicinesRes?.duLieu?.tongSoPhanTu ?? 0;

  const navigateToSection = (section: AdminSection) =>
    navigate(`/admin/${sectionPaths[section]}`);

  return (
    <div className={styles.pageWrapper}>
      <header className={styles.topBar}>
        <div className={styles.topBarRow}>
          <div className={styles.topBarStart}>
            {drawer.isDrawerMode && (
              <button
                ref={drawer.triggerRef}
                type="button"
                className={styles.menuBtn}
                onClick={drawer.open}
                aria-label={vi ? "Mở menu" : "Open menu"}
                aria-expanded={drawer.isOpen}
                aria-controls="admin-sidebar"
              >
                <Menu size={20} aria-hidden="true" />
              </button>
            )}
            <div className={styles.brand}>
              <span className={styles.brandTitle}>
                eClinic<span className={styles.brandTitleSuffix}>{" Admin Control Panel"}</span>
              </span>
              <span className={styles.brandTag}>
                {vi ? "Quản trị hệ thống" : "System Admin"}
              </span>
            </div>
          </div>

          <div className={styles.userInfo}>
            <AdminNotificationCenter onNavigate={navigateToSection} />
            <LanguageToggle />
            <button
              type="button"
              className={styles.backHomeBtn}
              onClick={() => {
                navigate("/home");
              }}
              aria-label={vi ? "Về trang chủ" : "Back to home"}
              title={vi ? "Về trang chủ" : "Back to home"}
            >
              <House aria-hidden="true" size={15} />
            </button>
            <UserProfile compact={isCompactTopBar} />
          </div>
        </div>
      </header>

      <main
        className={`${styles.container} ${isSidebarCollapsed && !drawer.isDrawerMode ? styles.containerCollapsed : ""}`}
      >
        <AdminSidebar
          activeSection={activeSection}
          onSelect={(s) => {
            drawer.close();
            navigateToSection(s);
          }}
          isCollapsed={isSidebarCollapsed && !drawer.isDrawerMode}
          onToggleCollapse={drawer.isDrawerMode ? undefined : handleToggleSidebarCollapse}
          isDrawer={drawer.isDrawerMode}
          isDrawerOpen={drawer.isOpen}
          onCloseDrawer={drawer.close}
        />
        {drawer.isOpen && (
          <div className={styles.drawerBackdrop} aria-hidden="true" {...drawer.backdropProps} />
        )}
        <div className={styles.content}>
          <div className={styles.welcomeHeader}>
            <h1 className={styles.welcomeTitle}>
              {vi
                ? sectionLabels[activeSection].vi
                : sectionLabels[activeSection].en}
            </h1>
            <p className={styles.welcomeSub}>
              {activeSection === "dashboard"
                ? vi
                  ? "Quản lý tài khoản, lịch khám và cấu hình hệ thống toàn diện."
                  : "Manage user accounts, appointments, and system configurations."
                : vi
                  ? `Không gian ${sectionLabels[activeSection].vi.toLowerCase()} của eClinic.`
                  : `eClinic ${sectionLabels[activeSection].en.toLowerCase()} workspace.`}
            </p>
          </div>

          {activeSection === "dashboard" && (
            <>
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <div className={styles.statIcon}>
                    <Stethoscope aria-hidden="true" />
                  </div>
                  <div className={styles.statInfo}>
                    <span className={styles.statValue}>
                      {isLoadingSummary
                        ? "..."
                        : (summary?.bacSiDangCongTac ?? 0)}
                    </span>
                    <span className={styles.statLabel}>
                      {vi ? "Bác sĩ hoạt động" : "Active Doctors"}
                    </span>
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statIcon}>
                    <UsersRound aria-hidden="true" />
                  </div>
                  <div className={styles.statInfo}>
                    <span className={styles.statValue}>
                      {isLoadingSummary
                        ? "..."
                        : (summary?.benhNhanDaDangKy ?? 0).toLocaleString()}
                    </span>
                    <span className={styles.statLabel}>
                      {vi ? "Tài khoản hệ thống" : "Registered Accounts"}
                    </span>
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statIcon}>
                    <CalendarDays aria-hidden="true" />
                  </div>
                  <div className={styles.statInfo}>
                    <span className={styles.statValue}>
                      {isLoadingSummary
                        ? "..."
                        : (summary?.luotDatTrongThang ?? 0)}
                    </span>
                    <span className={styles.statLabel}>
                      {vi ? "Lượt khám tháng này" : "Monthly Bookings"}
                    </span>
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div
                    className={styles.statIcon}
                    style={{ background: "#ede9fe", color: "#6d28d9" }}
                  >
                    <BookOpen aria-hidden="true" />
                  </div>
                  <div className={styles.statInfo}>
                    <span className={styles.statValue}>
                      {isLoadingSpecialties ? "..." : totalSpecialties}
                    </span>
                    <span className={styles.statLabel}>
                      {vi ? "Chuyên khoa khám" : "Medical Specialties"}
                    </span>
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div
                    className={styles.statIcon}
                    style={{ background: "#e0f2fe", color: "#0369a1" }}
                  >
                    <Building2 aria-hidden="true" />
                  </div>
                  <div className={styles.statInfo}>
                    <span className={styles.statValue}>
                      {isLoadingClinics ? "..." : totalClinics}
                    </span>
                    <span className={styles.statLabel}>
                      {vi ? "Phòng khám hoạt động" : "Active Clinics"}
                    </span>
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div
                    className={styles.statIcon}
                    style={{ background: "#ffedd5", color: "#c2410c" }}
                  >
                    <Pill aria-hidden="true" />
                  </div>
                  <div className={styles.statInfo}>
                    <span className={styles.statValue}>
                      {isLoadingMedicines ? "..." : totalMedicines}
                    </span>
                    <span className={styles.statLabel}>
                      {vi ? "Thuốc trong danh mục" : "Medicines in Catalog"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <AdminAnalyticsCharts />
              </div>
            </>
          )}

          {activeSection === "accounts" && <AdminAccountPanel />}

          {activeSection === "doctors" && <AdminDoctorPanel />}

          {children ??
            (activeSection !== "dashboard" &&
              activeSection !== "doctors" &&
              activeSection !== "accounts" && (
                <AdminOperationsPanel activeSection={activeSection} />
              ))}
        </div>
      </main>
    </div>
  );
}
