import { useState } from "react";
import type { FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import {
  validateFullName,
  validateEmail,
  validatePhoneNumber,
  validatePassword,
  validateDateOfBirth,
} from "@/utils/formValidators";
import { validatePasswordMatch, FieldError } from "@/utils/passwordMatchValidator";
import type { Lang } from "@/types/i18n";
import styles from "@/features/auth/login/LoginPagePatient.module.css";

export interface PatientRegistrationData {
  hoTen: string;
  /** Empty when the patient registers with a phone only. */
  email: string;
  matKhau: string;
  soDienThoai: string;
  /** YYYY-MM-DD */
  ngaySinh: string;
}

type RegisterFormProps = {
  lang: Lang;
  onSubmit: (data: PatientRegistrationData) => void;
  isLoading?: boolean;
};

export function RegisterForm({
  lang,
  onSubmit,
  isLoading = false,
}: RegisterFormProps) {
  const [hoTen, setHoTen] = useState("");
  const [email, setEmail] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [soDienThoai, setSoDienThoai] = useState("");
  const [ngaySinh, setNgaySinh] = useState("");
  const homNay = new Date().toLocaleDateString("en-CA");
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const clearFieldError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const errName = validateFullName(hoTen, lang);
    // Email is optional: only checked when filled
    const errEmail = email.trim() ? validateEmail(email, lang) : null;
    const errPhone = validatePhoneNumber(soDienThoai, lang);
    const errPw = validatePassword(matKhau, lang);
    const errConfirm = validatePasswordMatch(matKhau, confirmPassword, lang);
    const errDob = validateDateOfBirth(ngaySinh, lang);

    const newErrors = {
      hoTen: errName,
      email: errEmail,
      soDienThoai: errPhone,
      matKhau: errPw,
      confirmPassword: errConfirm,
      ngaySinh: errDob,
    };

    setErrors(newErrors);

    if (Object.values(newErrors).some(Boolean)) {
      return;
    }

    onSubmit({
      hoTen: hoTen.trim(),
      email: email.trim().toLowerCase(),
      matKhau,
      soDienThoai: soDienThoai.trim(),
      ngaySinh,
    });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form} noValidate>
      {/* Họ và tên */}
      <div className={styles.fieldGroup}>
        <label htmlFor="reg-fullname" className={styles.label}>
          {lang === "vi" ? "Họ và tên" : "Full Name"}{" "}
          <span className="text-rose-500 font-bold">*</span>
        </label>
        <input
          id="reg-fullname"
          type="text"
          autoComplete="name"
          maxLength={150}
          className={`${styles.input} ${errors.hoTen ? "border-rose-400 focus:border-rose-500 ring-1 ring-rose-200" : ""}`}
          placeholder={
            lang === "vi" ? "Nhập họ và tên đầy đủ" : "Enter your full name"
          }
          value={hoTen}
          onChange={(event) => {
            clearFieldError("hoTen");
            setHoTen(event.target.value);
          }}
          onBlur={() => {
            if (hoTen.trim()) {
              setErrors((prev) => ({ ...prev, hoTen: validateFullName(hoTen, lang) }));
            }
          }}
          disabled={isLoading}
        />
        <div className="flex justify-between items-center mt-1">
          <FieldError error={errors.hoTen} id="reg-fullname-error" />
          <span className="text-xs text-slate-400 ml-auto">
            {hoTen.length}/150
          </span>
        </div>
      </div>

      {/* Email */}
      <div className={styles.fieldGroup}>
        <label htmlFor="reg-email" className={styles.label}>
          {lang === "vi" ? "Email" : "Email Address"}
        </label>
        <input
          id="reg-email"
          type="email"
          autoComplete="email"
          maxLength={255}
          className={`${styles.input} ${errors.email ? "border-rose-400 focus:border-rose-500 ring-1 ring-rose-200" : ""}`}
          placeholder={lang === "vi" ? "ten@domain.com" : "name@example.com"}
          value={email}
          onChange={(event) => {
            clearFieldError("email");
            setEmail(event.target.value);
          }}
          onBlur={() => {
            if (email.trim()) {
              setErrors((prev) => ({ ...prev, email: validateEmail(email, lang) }));
            }
          }}
          disabled={isLoading}
        />
        <FieldError error={errors.email} id="reg-email-error" />
        <p className="text-[11px] text-slate-500 mt-1">
          {lang === "vi"
            ? "Không bắt buộc — dùng để đặt lại mật khẩu khi quên. Bỏ trống thì đăng nhập bằng số điện thoại ngay."
            : "Optional — used to reset your password. Leave blank to sign in with your phone right away."}
        </p>
      </div>

      {/* Số điện thoại */}
      <div className={styles.fieldGroup}>
        <label htmlFor="reg-phone" className={styles.label}>
          {lang === "vi" ? "Số điện thoại" : "Phone Number"}{" "}
          <span className="text-rose-500 font-bold">*</span>
        </label>
        <input
          id="reg-phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          maxLength={10}
          className={`${styles.input} ${errors.soDienThoai ? "border-rose-400 focus:border-rose-500 ring-1 ring-rose-200" : ""}`}
          placeholder={
            lang === "vi"
              ? "Đúng 10 chữ số, bắt đầu bằng số 0 (VD: 0912345678)"
              : "10 digits starting with 0"
          }
          value={soDienThoai}
          onChange={(event) => {
            clearFieldError("soDienThoai");
            setSoDienThoai(event.target.value.replace(/\D/g, ""));
          }}
          onBlur={() => {
            if (soDienThoai.trim()) {
              setErrors((prev) => ({ ...prev, soDienThoai: validatePhoneNumber(soDienThoai, lang) }));
            }
          }}
          disabled={isLoading}
        />
        <FieldError error={errors.soDienThoai} id="reg-phone-error" />
      </div>

      {/* Mật khẩu */}
      <div className={styles.fieldGroup}>
        <label htmlFor="reg-password" className={styles.label}>
          {lang === "vi" ? "Mật khẩu" : "Password"}{" "}
          <span className="text-rose-500 font-bold">*</span>
        </label>
        <input
          id="reg-password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          maxLength={72}
          className={`${styles.input} ${errors.matKhau ? "border-rose-400 focus:border-rose-500 ring-1 ring-rose-200" : ""}`}
          placeholder={
            lang === "vi"
              ? "Tối thiểu 6 ký tự, tối đa 72 ký tự"
              : "Min 6 characters, max 72 characters"
          }
          value={matKhau}
          onChange={(event) => {
            clearFieldError("matKhau");
            setMatKhau(event.target.value);
          }}
          onBlur={() => {
            if (matKhau) {
              setErrors((prev) => ({ ...prev, matKhau: validatePassword(matKhau, lang) }));
            }
          }}
          disabled={isLoading}
        />
        <FieldError error={errors.matKhau} id="reg-password-error" />
      </div>

      {/* Xác nhận mật khẩu */}
      <div className={styles.fieldGroup}>
        <label htmlFor="reg-confirm-password" className={styles.label}>
          {lang === "vi" ? "Xác nhận mật khẩu" : "Confirm Password"}{" "}
          <span className="text-rose-500 font-bold">*</span>
        </label>
        <input
          id="reg-confirm-password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          maxLength={72}
          className={`${styles.input} ${errors.confirmPassword ? "border-rose-400 focus:border-rose-500 ring-1 ring-rose-200" : ""}`}
          placeholder={
            lang === "vi" ? "Nhập lại mật khẩu đã nhập" : "Re-enter password"
          }
          value={confirmPassword}
          onChange={(event) => {
            clearFieldError("confirmPassword");
            setConfirmPassword(event.target.value);
          }}
          onBlur={() => {
            if (confirmPassword) {
              setErrors((prev) => ({ ...prev, confirmPassword: validatePasswordMatch(matKhau, confirmPassword, lang) }));
            }
          }}
          disabled={isLoading}
        />
        <FieldError error={errors.confirmPassword} id="reg-confirm-error" />
      </div>

      {/* Ngày sinh */}
      <div className={styles.fieldGroup}>
        <label htmlFor="reg-dob" className={styles.label}>
          {lang === "vi" ? "Ngày sinh" : "Date of birth"}{" "}
          <span className="text-rose-500 font-bold">*</span>
        </label>
        <input
          id="reg-dob"
          type="date"
          min="1900-01-01"
          max={homNay}
          autoComplete="bday"
          className={`${styles.input} ${errors.ngaySinh ? "border-rose-400 focus:border-rose-500 ring-1 ring-rose-200" : ""}`}
          value={ngaySinh}
          onChange={(event) => {
            clearFieldError("ngaySinh");
            setNgaySinh(event.target.value);
          }}
          onBlur={() => {
            if (ngaySinh) {
              setErrors((prev) => ({ ...prev, ngaySinh: validateDateOfBirth(ngaySinh, lang) }));
            }
          }}
          disabled={isLoading}
        />
        <FieldError error={errors.ngaySinh} id="reg-dob-error" />
        <p className="text-[11px] text-teal-800 bg-teal-50 border border-teal-200/80 rounded-lg p-2.5 mt-1.5 leading-relaxed">
          {lang === "vi"
            ? "Nếu bạn đã từng đặt lịch bằng số điện thoại này, hồ sơ khám cũ sẽ tự gắn vào tài khoản khi họ tên và ngày sinh trùng khớp."
            : "If you booked before with this phone number, your past visits are linked to the account automatically when your name and date of birth match."}
        </p>
      </div>

      <Button
        type="submit"
        variant="accent"
        size="lg"
        className={styles.submitBtn}
        disabled={isLoading}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{lang === "vi" ? "Đang xử lý..." : "Processing..."}</span>
          </span>
        ) : lang === "vi" ? (
          "Đăng ký tài khoản"
        ) : (
          "Register Account"
        )}
      </Button>
    </form>
  );
}
