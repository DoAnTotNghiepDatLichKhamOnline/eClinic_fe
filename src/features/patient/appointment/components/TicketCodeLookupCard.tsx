import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { ArrowRight, Loader2, Ticket } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/shared/context/LanguageContext";
import { patientBookingService } from "@/services/booking";
import { ECL_CODE_PATTERN } from "../appointment.utils";
import styles from "../MyAppointmentsPage.module.css";

const LAST_FOUR_PATTERN = /^\d{4}$/;

function getErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError<{ thongDiep?: string }>(error)) {
    return error.response?.data?.thongDiep || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

interface TicketCodeLookupCardProps {
  /** Booking code read from a QR code; the last-4 field then takes focus. Remount (key) to apply a new one. */
  initialMaTraCuu?: string;
}

/** Primary guest path: ECL lookup code + last 4 phone digits opens the ticket page. */
export function TicketCodeLookupCard({ initialMaTraCuu }: TicketCodeLookupCardProps) {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [maTraCuu, setMaTraCuu] = useState(initialMaTraCuu ?? "");
  const [bonSoCuoi, setBonSoCuoi] = useState("");
  const [validationErrors, setValidationErrors] = useState<{
    maTraCuu?: string;
    bonSoCuoi?: string;
  }>({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = {
      ...(!ECL_CODE_PATTERN.test(maTraCuu)
        ? {
            maTraCuu: t({
              en: "The booking code looks like ECL-yyyyMMdd-nnnn.",
              vi: "Mã tra cứu có dạng ECL-yyyyMMdd-nnnn",
            }),
          }
        : {}),
      ...(!LAST_FOUR_PATTERN.test(bonSoCuoi)
        ? {
            bonSoCuoi: t({
              en: "Enter exactly the last 4 digits of the phone number.",
              vi: "Nhập đúng 4 số cuối số điện thoại",
            }),
          }
        : {}),
    };
    setValidationErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    setError("");
    const fallback = t({
      en: "Could not open the ticket. Check the booking code and the last 4 phone digits.",
      vi: "Không mở được phiếu khám. Vui lòng kiểm tra mã tra cứu và 4 số cuối số điện thoại.",
    });
    try {
      const response = await patientBookingService.moPhieuKhamTheoMaTraCuu({
        maTraCuu: maTraCuu.trim().toUpperCase(),
        bonSoCuoi,
      });
      const maPhieuKham = response.duLieu?.maPhieuKham;
      if (!response.thanhCong || !maPhieuKham) {
        throw new Error(response.thongDiep || fallback);
      }
      navigate(`/phieu-kham/${encodeURIComponent(maPhieuKham)}`);
    } catch (submitError: unknown) {
      setError(getErrorMessage(submitError, fallback));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className={`${styles.card} ${styles.cardPrimary}`}>
      <h2 className={styles.cardTitle}>
        <Ticket size={19} aria-hidden="true" />
        {t({
          en: "Open your ticket with the booking code",
          vi: "Mở phiếu khám bằng mã tra cứu",
        })}
      </h2>
      <p className={styles.cardDescription}>
        {t({
          en: "Enter the ECL-… booking code printed on your ticket or email and the last 4 digits of the phone number used when booking (with a guardian: the guardian's number).",
          vi: "Nhập mã tra cứu ECL-… in trên phiếu khám / email và 4 số cuối số điện thoại đã dùng khi đặt lịch (có người giám hộ: số của người giám hộ).",
        })}
      </p>
      <form
        className={styles.form}
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        <div className={styles.fieldRow}>
          <label className={styles.field} htmlFor="ticket-booking-code">
            {t({ en: "Booking code", vi: "Mã tra cứu" })}
            <input
              id="ticket-booking-code"
              className={styles.input}
              value={maTraCuu}
              onChange={(event) => {
                setMaTraCuu(event.target.value);
                setValidationErrors((current) => ({ ...current, maTraCuu: undefined }));
                setError("");
              }}
              placeholder="ECL-20261204-0001"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={Boolean(validationErrors.maTraCuu)}
              aria-describedby={
                validationErrors.maTraCuu ? "ticket-booking-code-error" : undefined
              }
            />
            {validationErrors.maTraCuu && (
              <span
                id="ticket-booking-code-error"
                className={`${styles.message} ${styles.error}`}
                role="alert"
              >
                {validationErrors.maTraCuu}
              </span>
            )}
          </label>
          <label className={styles.field} htmlFor="ticket-phone-last-four">
            {t({ en: "Last 4 phone digits", vi: "4 số cuối SĐT" })}
            <input
              id="ticket-phone-last-four"
              className={styles.input}
              value={bonSoCuoi}
              onChange={(event) => {
                setBonSoCuoi(event.target.value.replace(/\D/g, "").slice(0, 4));
                setValidationErrors((current) => ({ ...current, bonSoCuoi: undefined }));
                setError("");
              }}
              inputMode="numeric"
              autoFocus={Boolean(initialMaTraCuu)}
              maxLength={4}
              autoComplete="off"
              placeholder="1234"
              aria-invalid={Boolean(validationErrors.bonSoCuoi)}
              aria-describedby={
                validationErrors.bonSoCuoi ? "ticket-phone-last-four-error" : undefined
              }
            />
            {validationErrors.bonSoCuoi && (
              <span
                id="ticket-phone-last-four-error"
                className={`${styles.message} ${styles.error}`}
                role="alert"
              >
                {validationErrors.bonSoCuoi}
              </span>
            )}
          </label>
        </div>
        {error && (
          <p className={`${styles.message} ${styles.error}`} role="alert">
            {error}
          </p>
        )}
        <button className={styles.submit} type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 size={17} className="animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight size={17} aria-hidden="true" />
          )}
          {isSubmitting
            ? t({ en: "Checking...", vi: "Đang kiểm tra..." })
            : t({ en: "Open ticket", vi: "Mở phiếu khám" })}
        </button>
      </form>
    </section>
  );
}
