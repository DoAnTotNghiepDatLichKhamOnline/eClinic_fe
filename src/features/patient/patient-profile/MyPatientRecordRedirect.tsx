import { Navigate, Link } from "react-router-dom";
import { FileText, Loader2 } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PatientPortal } from "@/features/patient/PatientPortal";
import { useHoSoBenhNhan } from "@/hooks/useBooking";
import styles from "./PatientProfilePage.module.css";

/**
 * /patient/my-record: sends the signed-in patient straight to their own Patient Record (/ho-so/<token>).
 * The record page's owner check opens the full history without the phone digits.
 * No record yet (404) or a record still waiting for verification -> a short explanation instead.
 */
export function MyPatientRecordRedirect() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { hoSo, isLoading } = useHoSoBenhNhan();

  if (isLoading) {
    return (
      <PatientPortal>
        <div className="flex min-h-[40vh] items-center justify-center" role="status">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-700" aria-label={vi ? "Đang tải" : "Loading"} />
        </div>
      </PatientPortal>
    );
  }

  if (hoSo?.maTokenNguoiBenh) {
    return <Navigate to={`/ho-so/${hoSo.maTokenNguoiBenh}`} replace />;
  }

  const choXacMinh = hoSo?.trangThaiLienKet === "CHO_XAC_MINH";
  return (
    <PatientPortal>
      <div className={styles.page}>
        <div className={styles.card}>
          <h1 className={styles.cardTitle}>
            <FileText size={16} aria-hidden="true" className="mr-2 inline" />
            {vi ? "Hồ sơ người bệnh của tôi" : "My patient record"}
          </h1>
          <p className="text-sm text-slate-700">
            {choXacMinh
              ? vi
                ? "Hồ sơ người bệnh của bạn đang chờ phòng khám xác minh trước khi gắn vào tài khoản. Bạn sẽ xem được hồ sơ ngay khi được duyệt."
                : "Your patient record is waiting for the clinic to verify it before it is linked to your account. You can open it as soon as it is approved."
              : vi
                ? "Tài khoản của bạn chưa có hồ sơ người bệnh. Hồ sơ được tạo khi bạn đặt lịch khám cho chính mình, hoặc khi bạn điền thông tin ở trang Hồ sơ & tài khoản."
                : "Your account has no patient record yet. One is created when you book a visit for yourself, or when you fill in your details on the Profile & account page."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/appointment" className={styles.btnPrimary}>
              {vi ? "Đặt lịch khám" : "Book a visit"}
            </Link>
            <Link to="/patient/patient-profile" className={styles.btnOutline}>
              {vi ? "Hồ sơ & tài khoản" : "Profile & account"}
            </Link>
          </div>
        </div>
      </div>
    </PatientPortal>
  );
}
