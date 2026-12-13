import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  Loader2,
  Search,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/features/landing/components/header/Header";
import { Footer } from "@/features/landing/components/footer/Footer";
import { Container } from "@/shared/components/layout/Container";
import { useLanguage } from "@/shared/context/LanguageContext";
import { patientBookingService } from "@/services/booking";
import { LostTicketLinkCard } from "./components/LostTicketLinkCard";
import { TicketCodeLookupCard } from "./components/TicketCodeLookupCard";
import { TicketQrLookupCard } from "./components/TicketQrLookupCard";
import styles from "./MyAppointmentsPage.module.css";

function getErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError<{ thongDiep?: string }>(error)) {
    return error.response?.data?.thongDiep || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export function MyAppointmentsPage() {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const vi = lang === "vi";

  const [maPhieuKham, setMaPhieuKham] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [isLookingUp, setIsLookingUp] = useState(false);
  // A booking code read from a QR code; the key remounts the code card prefilled, with fresh errors.
  const [qrBookingCode, setQrBookingCode] = useState<{ code: string; key: number } | null>(null);

  const handleLookup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = maPhieuKham.trim();
    if (!/^[a-zA-Z0-9_-]{43}$/.test(code)) {
      setLookupError(
        t({
          en: "The link code is exactly 43 characters. Have an ECL-… code? Use the booking code form above.",
          vi: "Mã liên kết gồm đúng 43 ký tự. Có mã ECL-…? Dùng ô mã tra cứu ở trên.",
        }),
      );
      return;
    }

    setIsLookingUp(true);
    setLookupError("");
    try {
      const response = await patientBookingService.traCuuPhieuKham(code);
      if (!response.thanhCong || !response.duLieu) {
        throw new Error(
          response.thongDiep ||
            t({
              en: "Appointment ticket not found.",
              vi: "Không tìm thấy phiếu khám.",
            }),
        );
      }
      navigate(`/phieu-kham/${encodeURIComponent(code)}`);
    } catch (error: unknown) {
      setLookupError(
        getErrorMessage(
          error,
          t({
            en: "Could not find this appointment. Check the code and try again.",
            vi: "Không tìm thấy lịch khám. Vui lòng kiểm tra mã và thử lại.",
          }),
        ),
      );
    } finally {
      setIsLookingUp(false);
    }
  };

  return (
    <>
      <Header />
      <main className={styles.page}>
        <Container>
          <div className={styles.content}>
            <section className={styles.intro}>
              <span className={styles.icon} aria-hidden="true">
                <CalendarCheck2 size={26} />
              </span>
              <h1 className={styles.title}>
                {t({ en: "My appointments", vi: "Lịch khám của tôi" })}
              </h1>
              <p className={styles.description}>
                {t({
                  en: "Open your appointment ticket with the ECL booking code and the last 4 phone digits to review, cancel, or reschedule your visit. No account is needed.",
                  vi: "Mở phiếu khám bằng mã tra cứu ECL và 4 số cuối số điện thoại để xem, hủy hoặc đổi lịch. Bạn không cần tạo tài khoản.",
                })}
              </p>
            </section>

            <div className={styles.cards}>
              <TicketCodeLookupCard
                key={qrBookingCode?.key ?? 0}
                initialMaTraCuu={qrBookingCode?.code}
              />

              <p className={styles.secondaryHeading}>
                {t({ en: "Other options", vi: "Cách khác" })}
              </p>

              <TicketQrLookupCard
                onBookingCode={(code) =>
                  setQrBookingCode((current) => ({ code, key: (current?.key ?? 0) + 1 }))
                }
              />

              <section className={styles.card}>
                <h2 className={styles.cardTitle}>
                  <Search size={19} aria-hidden="true" />
                  {t({
                    en: "Have the 43-character link code?",
                    vi: "Có mã liên kết 43 ký tự?",
                  })}
                </h2>
                <p className={styles.cardDescription}>
                  {t({
                    en: "Enter the secure link code from your confirmation email or booking page.",
                    vi: "Nhập mã liên kết bảo mật trong email xác nhận hoặc trang đặt lịch.",
                  })}
                </p>
                <form className={styles.form} onSubmit={handleLookup} noValidate>
                  <label className={styles.field} htmlFor="appointment-ticket-code">
                    {t({
                      en: "Appointment link code (43 characters)",
                      vi: "Mã liên kết phiếu khám (43 ký tự)",
                    })}
                    <input
                      id="appointment-ticket-code"
                      className={styles.input}
                      value={maPhieuKham}
                      onChange={(event) => {
                        setMaPhieuKham(event.target.value);
                        setLookupError("");
                      }}
                      maxLength={43}
                      minLength={43}
                      pattern="[a-zA-Z0-9_-]{43}"
                      autoComplete="off"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      inputMode="text"
                      aria-invalid={Boolean(lookupError)}
                      aria-describedby={
                        lookupError ? "appointment-lookup-error" : "appointment-code-hint"
                      }
                      placeholder={vi ? "Token gồm 43 ký tự" : "43-character token"}
                    />
                    <span id="appointment-code-hint" className={styles.hint}>
                      {t({
                        en: "The link code is case-sensitive.",
                        vi: "Mã liên kết phân biệt chữ hoa/thường.",
                      })}
                    </span>
                  </label>
                  {lookupError && (
                    <p
                      id="appointment-lookup-error"
                      className={`${styles.message} ${styles.error}`}
                      role="alert"
                    >
                      {lookupError}
                    </p>
                  )}
                  <button className={styles.submit} type="submit" disabled={isLookingUp}>
                    {isLookingUp ? (
                      <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <ArrowRight size={17} aria-hidden="true" />
                    )}
                    {isLookingUp
                      ? t({ en: "Checking...", vi: "Đang kiểm tra..." })
                      : t({ en: "Check appointment", vi: "Kiểm tra lịch khám" })}
                  </button>
                </form>
              </section>

              <LostTicketLinkCard />
            </div>

            <Link to="/appointment" className={styles.backLink}>
              <ArrowLeft size={16} aria-hidden="true" />
              {t({ en: "Book an appointment", vi: "Đặt lịch khám" })}
            </Link>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
