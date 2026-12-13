import { FileText, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import styles from "./PatientProfilePage.module.css";

type MyRecordCardProps = {
  vi: boolean;
  maNguoiBenh?: string | null;
};

/**
 * The signed-in patient's own Patient Record: code plus a primary button. The button goes through
 * /patient/my-record, which opens /ho-so/<token>; the owner check there skips the phone digits.
 */
export function MyRecordCard({ vi, maNguoiBenh }: MyRecordCardProps) {
  if (!maNguoiBenh) return null;
  return (
    <div className={`${styles.card} ${styles.recordCard}`}>
      <div className={styles.recordCardBody}>
        <span className={styles.recordCardIcon}>
          <FileText size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 className={styles.cardTitle}>
            {vi ? "Hồ sơ người bệnh của tôi" : "My patient record"}
          </h2>
          <p className={styles.recordCardText}>
            {vi ? "Mã người bệnh: " : "Patient record code: "}
            <span className={styles.recordCardCode}>{maNguoiBenh}</span>
          </p>
          <p className={styles.recordCardHint}>
            {vi
              ? "Mọi lượt khám, đơn thuốc và kết quả của bạn ở cùng một nơi."
              : "All your visits, prescriptions and results in one place."}
          </p>
        </div>
      </div>
      <Link to="/patient/my-record" className={styles.btnPrimary}>
        {vi ? "Xem hồ sơ người bệnh" : "View patient record"}
        <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </div>
  );
}
