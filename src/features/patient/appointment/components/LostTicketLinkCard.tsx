import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Mail } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { patientBookingService } from "@/services/booking";
import { getApiErrorMessage, mapApiFieldErrors } from "@/utils/apiError";
import { validatePhoneNumber } from "@/utils/formValidators";
import { ECL_CODE_PATTERN } from "../appointment.utils";
import styles from "../MyAppointmentsPage.module.css";

/** Seconds the button stays disabled after a send (the backend allows 3 sends per phone or code per hour). */
const COOLDOWN_SECONDS = 30;

type FieldErrors = { maTraCuu?: string; soDienThoai?: string };

/** Lost-link recovery: phone (and optional ECL code) → the backend resends the ticket link by SMS and email on file. */
export function LostTicketLinkCard() {
  const { lang, t } = useLanguage();

  const [maTraCuu, setMaTraCuu] = useState("");
  const [soDienThoai, setSoDienThoai] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = maTraCuu.trim();
    const phone = soDienThoai.replace(/[\s.-]/g, "");
    const phoneError = !phone
      ? t({
          en: "Enter the phone number used when booking.",
          vi: "Vui lòng nhập số điện thoại đã dùng khi đặt lịch.",
        })
      : (validatePhoneNumber(phone, lang) ?? undefined);
    const nextErrors: FieldErrors = {
      ...(code && !ECL_CODE_PATTERN.test(code)
        ? {
            maTraCuu: t({
              en: "The booking code looks like ECL-yyyyMMdd-nnnn.",
              vi: "Mã tra cứu có dạng ECL-yyyyMMdd-nnnn",
            }),
          }
        : {}),
      ...(phoneError ? { soDienThoai: phoneError } : {}),
    };
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      document
        .getElementById(nextErrors.maTraCuu ? "appointment-lookup-code" : "appointment-phone")
        ?.focus();
      return;
    }
    if (isSubmitting || secondsLeft > 0) return;

    setIsSubmitting(true);
    setError("");
    setSuccess("");
    const fallbackError = t({
      en: "Could not request the appointment link. Check the lookup code and phone number.",
      vi: "Không thể yêu cầu gửi liên kết. Vui lòng kiểm tra mã tra cứu và số điện thoại.",
    });
    const fallbackSuccess = t({
      en: "If the phone number (and the booking code, if entered) match an appointment, the ticket link has been sent by SMS to that number and to the appointment email (if any). Without a booking code we send the most recently booked ticket. Nothing arrived? Contact the reception desk with your national ID card.",
      vi: "Nếu số điện thoại (và mã tra cứu, nếu có nhập) khớp với 1 lịch hẹn, liên kết phiếu khám đã được gửi qua SMS tới số đó và tới email của lịch hẹn (nếu có). Không nhập mã tra cứu: gửi phiếu của lịch đặt gần nhất. Không nhận được: liên hệ quầy tiếp đón và mang theo CCCD.",
    });
    try {
      const response = await patientBookingService.capLaiLienKet({
        soDienThoai: phone,
        ...(code ? { maTraCuu: code.toUpperCase() } : {}),
      });
      if (!response.thanhCong) {
        throw new Error(response.thongDiep || fallbackError);
      }
      setSuccess(response.thongDiep || fallbackSuccess);
      setSecondsLeft(COOLDOWN_SECONDS);
    } catch (cause: unknown) {
      const { fieldErrors: apiFieldErrors } = mapApiFieldErrors(cause, {
        maTraCuu: "maTraCuu",
        soDienThoai: "soDienThoai",
      });
      if (Object.keys(apiFieldErrors).length > 0) setFieldErrors(apiFieldErrors);
      else setError(getApiErrorMessage(cause, fallbackError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearFeedback = (field: keyof FieldErrors) => {
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setError("");
    setSuccess("");
    setSecondsLeft(0);
  };

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>
        <Mail size={19} aria-hidden="true" />
        {t({ en: "Lost your appointment link?", vi: "Mất liên kết phiếu khám?" })}
      </h2>
      <p className={styles.cardDescription}>
        {t({
          en: "Enter the phone number used when booking and we will resend the ticket link by SMS and email (if any).",
          vi: "Nhập số điện thoại đã dùng khi đặt lịch. Hệ thống sẽ gửi lại liên kết phiếu khám qua SMS và email (nếu có).",
        })}
      </p>
      <form
        className={styles.form}
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        <label className={styles.field} htmlFor="appointment-lookup-code">
          {t({ en: "Lookup code (optional)", vi: "Mã tra cứu (không bắt buộc)" })}
          <input
            id="appointment-lookup-code"
            className={styles.input}
            value={maTraCuu}
            onChange={(event) => {
              setMaTraCuu(event.target.value);
              clearFeedback("maTraCuu");
            }}
            placeholder="ECL-20261204-0001"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={Boolean(fieldErrors.maTraCuu)}
            aria-describedby={
              fieldErrors.maTraCuu
                ? "appointment-lookup-code-error"
                : "appointment-lookup-code-hint"
            }
          />
          <span id="appointment-lookup-code-hint" className={styles.hint}>
            {t({
              en: "Don't remember it? Leave it blank and we will send the most recently booked ticket.",
              vi: "Không nhớ mã? Để trống, hệ thống gửi phiếu của lịch đặt gần nhất.",
            })}
          </span>
          {fieldErrors.maTraCuu && (
            <span
              id="appointment-lookup-code-error"
              className={`${styles.message} ${styles.error}`}
              role="alert"
            >
              {fieldErrors.maTraCuu}
            </span>
          )}
        </label>
        <label className={styles.field} htmlFor="appointment-phone">
          {t({ en: "Phone number used when booking", vi: "Số điện thoại đã dùng khi đặt lịch" })}
          <input
            id="appointment-phone"
            className={styles.input}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0912345678"
            value={soDienThoai}
            onChange={(event) => {
              setSoDienThoai(event.target.value);
              clearFeedback("soDienThoai");
            }}
            aria-invalid={Boolean(fieldErrors.soDienThoai)}
            aria-describedby={
              fieldErrors.soDienThoai ? "appointment-phone-error" : undefined
            }
          />
          {fieldErrors.soDienThoai && (
            <span
              id="appointment-phone-error"
              className={`${styles.message} ${styles.error}`}
              role="alert"
            >
              {fieldErrors.soDienThoai}
            </span>
          )}
        </label>
        {error && (
          <p className={`${styles.message} ${styles.error}`} role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className={`${styles.message} ${styles.success}`} role="status">
            {success}
          </p>
        )}
        <button
          className={styles.submit}
          type="submit"
          disabled={isSubmitting || secondsLeft > 0}
        >
          {isSubmitting ? (
            <Loader2 size={17} className="animate-spin" aria-hidden="true" />
          ) : (
            <Mail size={17} aria-hidden="true" />
          )}
          {isSubmitting
            ? t({ en: "Sending request...", vi: "Đang gửi yêu cầu..." })
            : secondsLeft > 0
              ? t({ en: "Resend in {n}s", vi: "Gửi lại sau {n}s" }).replace(
                  "{n}",
                  String(secondsLeft),
                )
              : t({ en: "Resend appointment link", vi: "Gửi lại liên kết phiếu khám" })}
        </button>
      </form>
    </section>
  );
}
