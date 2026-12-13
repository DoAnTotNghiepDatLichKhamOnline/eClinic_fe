declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              type?: "standard" | "icon";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              width?: string | number;
            }
          ) => void;
        };
      };
    };
  }
}


import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, ArrowRight, Check } from "lucide-react";
import { Header } from "@/features/landing/components/header/Header";
import { Footer } from "@/features/landing/components/footer/Footer";
import { useLanguage } from "@/shared/context/LanguageContext";
import { useAuth } from "@/shared/context/AuthContext";
import { notifyAuth } from "@/utils/authNotification";
import { LoginForm } from "./LoginForm";
import styles from "./LoginPagePatient.module.css";

export function LoginPagePatient() {
  const { lang } = useLanguage();
  const { loginWithCredentials, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedPath = (location.state as { from?: unknown } | null)?.from;
  const redirectTo =
    typeof requestedPath === "string" &&
      (requestedPath === "/patient" || requestedPath.startsWith("/patient/"))
      ? requestedPath
      : "/home";

  // Form states; registration hands over the phone it just used (state.tenDangNhap)
  const prefilledIdentifier = (location.state as { tenDangNhap?: unknown } | null)?.tenDangNhap;
  const [loginIdentifier, setLoginIdentifier] = useState(
    typeof prefilledIdentifier === "string" ? prefilledIdentifier : "",
  );
  const [isLoading, setIsLoading] = useState(false);
  const googleBtnContainerRef = useRef<HTMLDivElement>(null);
  const [gisLoaded, setGisLoaded] = useState(false);
  const [gisError, setGisError] = useState<string | null>(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!googleClientId) return;

    const existing = window.google?.accounts?.id;

    if (existing) {
      setGisLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;

    script.onload = () => setGisLoaded(true);

    script.onerror = () =>
      setGisError(
        lang === "vi"
          ? "Không thể tải Google Identity Services."
          : "Failed to load Google Identity Services.",
      );

    document.head.appendChild(script);
  }, [googleClientId, lang]);

  useEffect(() => {
    if (
      !gisLoaded ||
      !googleClientId ||
      !googleBtnContainerRef.current ||
      !window.google
    ) {
      return;
    }

    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: async (response) => {
        await handleGoogleSubmit(response.credential);
      },
    });

    googleBtnContainerRef.current.innerHTML = "";

    window.google.accounts.id.renderButton(
      googleBtnContainerRef.current,
      {
        theme: "outline",
        size: "large",
        width: 320,
      }
    );
  }, [gisLoaded, googleClientId]);

  const handleLoginSubmit = async (e: FormEvent, password: string) => {
    e.preventDefault();
    if (!loginIdentifier.trim() || !password) return;

    setIsLoading(true);
    try {
      await loginWithCredentials({
        tenDangNhap: loginIdentifier.trim(),
        matKhau: password,
      });

      notifyAuth(
        "success",
        lang === "vi" ? "Đăng nhập thành công" : "Login successful",
        lang === "vi" ? "Chào mừng bạn quay trở lại eClinic." : "Welcome back to eClinic.",
      );

      setTimeout(() => {
        navigate(redirectTo, { replace: true });
      }, 400);
    } catch (err: any) {
      const msg =
        err?.response?.data?.thongDiep ||
        err?.message ||
        (lang === "vi"
          ? "Đăng nhập thất bại. Vui lòng kiểm tra số điện thoại/email và mật khẩu."
          : "Login failed. Please check your credentials.");
      notifyAuth(
        "error",
        lang === "vi" ? "Đăng nhập không thành công" : "Login Failed",
        msg,
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    navigate("/forgot-password");
  };


  const handleGoogleSubmit = async (token: string) => {
    setIsLoading(true);
    try {
      await loginWithGoogle(token.trim());
      notifyAuth(
        "success",
        lang === "vi" ? "Đăng nhập Google thành công" : "Google sign-in successful",
        lang === "vi" ? "Chào mừng bạn đến với eClinic." : "Welcome to eClinic.",
      );
      setTimeout(() => {
        navigate(redirectTo, { replace: true });
      }, 400);
    } catch (err: any) {
      const serverMsg = err?.response?.data?.thongDiep;
      const errorCode = err?.response?.data?.maLoi;
      let msg = serverMsg || err?.message;

      if (errorCode === "GOOGLE_TOKEN_KHONG_HOP_LE") {
        msg =
          lang === "vi"
            ? "Mã xác thực Google không hợp lệ, đã hết hạn hoặc email chưa được xác minh từ Google."
            : "Google token is invalid, expired, or the Google email is not verified.";
      } else if (errorCode === "DANG_NHAP_GOOGLE_KHONG_HO_TRO") {
        msg =
          lang === "vi"
            ? "Tài khoản Bác sĩ / Quản trị viên không hỗ trợ đăng nhập qua Google. Vui lòng sử dụng email và mật khẩu."
            : "Doctor/Admin accounts cannot sign in via Google. Please use email and password.";
      } else if (errorCode === "TAI_KHOAN_BI_VO_HIEU_HOA") {
        msg =
          lang === "vi"
            ? "Tài khoản liên kết đã bị khóa hoặc vô hiệu hóa. Vui lòng liên hệ ban quản trị để được hỗ trợ."
            : "Your account has been locked or disabled. Please contact the administrator.";
      } else if (errorCode === "EMAIL_DA_DANG_KY_MAT_KHAU") {
        msg =
          lang === "vi"
            ? "Email đã được liên kết với một tài khoản Google khác, hoặc Google không đảm bảo người đăng nhập là chủ email."
            : "Email is already linked to another Google account or ownership cannot be verified.";
      } else if (errorCode === "XUNG_DOT_DU_LIEU") {
        msg =
          lang === "vi"
            ? "Hệ thống đang xử lý yêu cầu đăng nhập của bạn, vui lòng thử lại sau giây lát."
            : "Conflict occurred during account provisioning. Please try again shortly.";
      } else if (errorCode === "DANG_NHAP_GOOGLE_KHONG_KHA_DUNG") {
        msg =
          lang === "vi"
            ? "Hệ thống máy chủ chưa cấu hình Google OAuth Client hoặc gặp lỗi kết nối tới Google."
            : "Google OAuth is not configured on the server yet or cannot reach Google.";
      }

      notifyAuth(
        "error",
        lang === "vi" ? "Đăng nhập Google thất bại" : "Google Sign-in Failed",
        msg || (lang === "vi" ? "Đã có lỗi xảy ra." : "An error occurred."),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <Header />

      <main className={styles.mainContent}>
        <div className={styles.layoutGrid}>
          {/* Left section: Branding & Highlights */}
          <div className={styles.leftSection}>
            <div className={styles.brandTag}>
              <span className={styles.brandDot} />
              {lang === "vi"
                ? "Hệ thống y tế điện tử eClinic"
                : "eClinic Healthcare System"}
            </div>

            <h1 className={styles.heroTitle}>
              {lang === "vi" ? (
                <>
                  Chăm sóc sức khỏe{" "}
                  <span className={styles.heroTitleHighlight}>toàn diện</span>{" "}
                  cùng eClinic
                </>
              ) : (
                <>
                  Comprehensive{" "}
                  <span className={styles.heroTitleHighlight}>Healthcare</span>{" "}
                  with eClinic
                </>
              )}
            </h1>

            <p className={styles.heroSubtitle}>
              {lang === "vi"
                ? "Đăng nhập để đặt lịch khám, theo dõi hồ sơ sức khỏe và kết nối với đội ngũ y tế eClinic."
                : "Log in to book appointments, follow your health records, and connect with eClinic care teams."}
            </p>

            <div className={styles.featuresList}>
              <div className={styles.featureItem}>
                <span className={styles.featureIcon}>
                  <Check aria-hidden="true" size={14} />
                </span>
                <span>
                  {lang === "vi"
                    ? "Đặt lịch khám nhanh chóng với bác sĩ hàng đầu"
                    : "Quick appointment booking with top doctors"}
                </span>
              </div>
              <div className={styles.featureItem}>
                <span className={styles.featureIcon}>
                  <Check aria-hidden="true" size={14} />
                </span>
                <span>
                  {lang === "vi"
                    ? "Quản lý hồ sơ y tế bảo mật, liên kết tự động qua số điện thoại"
                    : "Secure medical records linked by phone number"}
                </span>
              </div>
              <div className={styles.featureItem}>
                <span className={styles.featureIcon}>
                  <Check aria-hidden="true" size={14} />
                </span>
                <span>
                  {lang === "vi"
                    ? "Tra cứu phiếu khám và kết quả xét nghiệm 24/7"
                    : "Look up exam vouchers and medical results 24/7"}
                </span>
              </div>
            </div>
          </div>

          {/* Right section: Patient login */}
          <div className={styles.rightSection}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>
                  {lang === "vi" ? "Đăng nhập bệnh nhân" : "Patient Login"}
                </h2>
                <p className={styles.cardSubtitle}>
                  {lang === "vi"
                    ? "Chào mừng bạn quay lại eClinic"
                    : "Welcome back to eClinic"}
                </p>
              </div>

              <LoginForm
                lang={lang}
                identifier={loginIdentifier}
                onIdentifierChange={setLoginIdentifier}
                onSubmit={handleLoginSubmit}
                onForgotPassword={handleForgotPassword}
                isLoading={isLoading}
              />

              <div className="flex flex-col items-center justify-center gap-3 py-4">
                <div
                  ref={googleBtnContainerRef}
                  className="min-h-[44px] flex items-center justify-center"
                />

                {gisError && (
                  <div className="flex items-start gap-1.5 rounded-md bg-rose-50 border border-rose-200 px-3 py-2 w-full">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-500 mt-0.5" />
                    <p className="text-xs text-rose-700">
                      {lang === "vi"
                        ? "Trình duyệt đang chặn popup Google."
                        : "Google popup is blocked by your browser."}

                      {/* popupBlocked state removed — inline Google button renders in-page and does not use a popup */}
                    </p>
                  </div>
                )}
              </div>

              <div className={styles.registerLinkWrapper}>
                <span>
                  {lang === "vi"
                    ? "Chưa có tài khoản?"
                    : "Don't have an account?"}
                </span>
                <Link to="/register" className={styles.staffLink}>
                  {lang === "vi" ? "Đăng ký ngay" : "Create an account"}
                </Link>
              </div>

              <div className={styles.staffLinkWrapper}>
                <Link to="/doctor/login" className={styles.staffLink}>
                  {lang === "vi"
                    ? "Đăng nhập dành cho Admin & Bác sĩ"
                    : "Admin & Doctor Login"}
                  <ArrowRight aria-hidden="true" size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
