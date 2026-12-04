import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, CheckCircle2, Mail, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Header } from "@/features/landing/components/header/Header";
import { Footer } from "@/features/landing/components/footer/Footer";
import { Button } from "@/shared/components/ui/Button";
import { useLanguage } from "@/shared/context/LanguageContext";
import { authService } from "@/services/identity/authService";
import { validateLoginIdentifier } from "@/utils/formValidators";
import { FieldError } from "@/utils/passwordMatchValidator";
import styles from "@/features/auth/login/LoginPagePatient.module.css";
import pageStyles from "./ForgotPasswordPatient.module.css";

const genericSuccessMessage =
  "Nếu tài khoản có email, liên kết đặt lại mật khẩu đã được gửi tới email đó.";

export function ForgotPasswordPatient() {
  const { lang } = useLanguage();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const err = validateLoginIdentifier(email, lang);
    setEmailError(err);
    if (err) return;

    setIsSubmitting(true);
    try {
      await authService.quenMatKhau({ tenDangNhap: email.trim() });
      setSubmitted(true);
    } catch {
      // Theo nguyên tắc bảo mật, hiển thị thông báo chung ngay cả khi email không tồn tại
      setSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <Header />
      <main className={styles.mainContent}>
        <div className={styles.layoutGrid}>
          <section className={styles.leftSection}>
            <div className={styles.brandTag}>
              <span className={styles.brandDot} />
              {lang === "vi"
                ? "Bảo mật tài khoản eClinic"
                : "eClinic Account Security"}
            </div>
            <h1 className={styles.heroTitle}>
              {lang === "vi" ? (
                <>
                  Khôi phục quyền truy cập{" "}
                  <span className={styles.heroTitleHighlight}>an toàn</span>
                </>
              ) : (
                <>
                  Restore access{" "}
                  <span className={styles.heroTitleHighlight}>securely</span>
                </>
              )}
            </h1>
            <p className={styles.heroSubtitle}>
              {lang === "vi"
                ? "Nhập số điện thoại hoặc email đã đăng ký. Liên kết đặt lại mật khẩu được gửi tới email của tài khoản."
                : "Enter your registered phone number or email. The reset link is sent to the account's email."}
            </p>
          </section>

          <section className={styles.rightSection}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={pageStyles.icon} aria-hidden="true">
                  <Mail size={22} />
                </div>
                <h2 className={styles.cardTitle}>
                  {lang === "vi" ? "Quên mật khẩu" : "Forgot password"}
                </h2>
                <p className={styles.cardSubtitle}>
                  {lang === "vi"
                    ? "Chúng tôi sẽ gửi hướng dẫn khôi phục đến email của bạn."
                    : "We will send recovery instructions to your email."}
                </p>
              </div>

              {submitted ? (
                <div className={pageStyles.successMessage} role="status">
                  <CheckCircle2 size={20} aria-hidden="true" />
                  <p>
                    {lang === "vi"
                      ? genericSuccessMessage
                      : "If the account has an email address, a password reset link has been sent to it."}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className={styles.form}>
                  <div className={styles.fieldGroup}>
                    <label
                      htmlFor="forgot-password-email"
                      className={styles.label}
                    >
                      {lang === "vi" ? "Số điện thoại hoặc email" : "Phone number or email"}
                    </label>
                    <input
                      id="forgot-password-email"
                      name="email"
                      type="text"
                      autoComplete="username"
                      maxLength={255}
                      className={`${styles.input} ${emailError ? "border-rose-400 focus:border-rose-500 ring-1 ring-rose-200" : ""}`}
                      placeholder={
                        lang === "vi"
                          ? "VD: 0912345678 hoặc ten@email.com"
                          : "e.g. 0912345678 or name@email.com"
                      }
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (emailError) setEmailError(null);
                      }}
                      onBlur={() => {
                        if (email.trim()) setEmailError(validateLoginIdentifier(email, lang));
                      }}
                      disabled={isSubmitting}
                    />
                    <FieldError error={emailError} id="forgot-email-error" />
                  </div>
                  <p className={pageStyles.securityNote}>
                    {lang === "vi"
                      ? "Tài khoản chỉ đăng ký bằng số điện thoại (chưa có email) không nhận được liên kết. Hãy thêm email ở trang Hồ sơ & tài khoản khi còn đăng nhập được, hoặc liên hệ phòng khám để được hỗ trợ."
                      : "A phone-only account (no email) can't receive a link. Add an email on the Profile & account page while you can still sign in, or contact the clinic for help."}
                  </p>
                  <p className={pageStyles.securityNote}>
                    {lang === "vi"
                      ? "Liên kết đặt lại mật khẩu có hiệu lực trong 15 phút và chỉ sử dụng một lần."
                      : "The password reset link is valid for 15 minutes and can only be used once."}
                  </p>
                  <Button
                    type="submit"
                    variant="accent"
                    size="lg"
                    className={styles.submitBtn}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {lang === "vi" ? "Đang gửi..." : "Sending..."}
                        </span>
                      </span>
                    ) : lang === "vi" ? (
                      "Gửi liên kết khôi phục"
                    ) : (
                      "Send Recovery Link"
                    )}
                  </Button>
                </form>
              )}

              <div className={styles.registerLinkWrapper}>
                <Link to="/login" className={pageStyles.backLink}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  {lang === "vi" ? "Quay lại đăng nhập" : "Back to login"}
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
