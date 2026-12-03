export type Lang = "vi" | "en";

/**
 * Validates full name: required, max 150 chars.
 */
export function validateFullName(name: string, lang: Lang): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return lang === "vi"
      ? "Họ và tên không được để trống."
      : "Full name is required.";
  }
  if (trimmed.length > 150) {
    return lang === "vi"
      ? "Họ và tên tối đa 150 ký tự."
      : "Full name must not exceed 150 characters.";
  }
  return null;
}

/**
 * Validates email address: required, standard regex, max 255 chars.
 */
export function validateEmail(email: string, lang: Lang): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return lang === "vi"
      ? "Địa chỉ email không được để trống."
      : "Email address is required.";
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed) || trimmed.length > 255) {
    return lang === "vi"
      ? "Địa chỉ email không đúng định dạng (VD: example@email.com)."
      : "Invalid email format (e.g. example@email.com).";
  }
  return null;
}

/**
 * Validates password: required, 6 to 72 chars.
 */
export function validatePassword(password: string, lang: Lang): string | null {
  if (!password) {
    return lang === "vi"
      ? "Mật khẩu không được để trống."
      : "Password is required.";
  }
  if (password.length < 6) {
    return lang === "vi"
      ? "Mật khẩu phải có ít nhất 6 ký tự."
      : "Password must be at least 6 characters.";
  }
  if (password.length > 72) {
    return lang === "vi"
      ? "Mật khẩu tối đa 72 ký tự."
      : "Password must not exceed 72 characters.";
  }
  return null;
}

/**
 * Validates Vietnamese phone number: 10 digits starting with 0.
 */
export function validatePhoneNumber(phone: string, lang: Lang): string | null {
  const trimmed = phone.trim();
  if (!trimmed) {
    return lang === "vi"
      ? "Số điện thoại không được để trống."
      : "Phone number is required.";
  }
  const phoneRegex = /^0\d{9}$/;
  if (!phoneRegex.test(trimmed)) {
    return lang === "vi"
      ? "Số điện thoại phải đúng 10 chữ số và bắt đầu bằng số 0 (VD: 0912345678)."
      : "Phone number must be exactly 10 digits starting with 0.";
  }
  return null;
}

/** Strips spaces, dots and dashes people type between phone digits: "090 123.45-67" -> "0901234567". */
export function normalizePhoneInput(value: string): string {
  return value.replace(/[\s.-]/g, "");
}

/**
 * Validates the login identifier: a phone number (0 + 9 digits, separators allowed) or an email.
 * Mirrors the backend rule: anything shaped like a phone is looked up as a phone, the rest as an email.
 */
export function validateLoginIdentifier(value: string, lang: Lang): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return lang === "vi"
      ? "Số điện thoại hoặc email không được để trống."
      : "Phone number or email is required.";
  }
  if (/^0\d{9}$/.test(normalizePhoneInput(trimmed))) return null;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed) || trimmed.length > 255) {
    return lang === "vi"
      ? "Nhập số điện thoại 10 số (VD: 0912345678) hoặc email hợp lệ."
      : "Enter a 10-digit phone number (e.g. 0912345678) or a valid email.";
  }
  return null;
}

/**
 * Validates a date of birth (YYYY-MM-DD): required, not in the future, not before 1900.
 */
export function validateDateOfBirth(value: string, lang: Lang): string | null {
  if (!value) {
    return lang === "vi" ? "Ngày sinh không được để trống." : "Date of birth is required.";
  }
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime()) || date.getFullYear() < 1900) {
    return lang === "vi" ? "Ngày sinh không hợp lệ." : "Invalid date of birth.";
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date >= today) {
    return lang === "vi"
      ? "Ngày sinh phải trước ngày hôm nay."
      : "Date of birth must be before today.";
  }
  return null;
}

/**
 * Validates CCCD / Citizen ID: 12 digits.
 */
export function validateCCCD(
  cccd: string,
  lang: Lang,
  optional = false,
): string | null {
  const trimmed = cccd.trim();
  if (!trimmed) {
    if (optional) return null;
    return lang === "vi"
      ? "Số CCCD không được để trống."
      : "Citizen ID is required.";
  }
  const cccdRegex = /^\d{12}$/;
  if (!cccdRegex.test(trimmed)) {
    return lang === "vi"
      ? "Số CCCD phải gồm đúng 12 chữ số."
      : "Citizen ID must be exactly 12 digits.";
  }
  return null;
}

/**
 * Validates appointment lookup code / ticket code.
 */
export function validateAppointmentCode(code: string, lang: Lang): string | null {
  const trimmed = code.trim();
  if (!trimmed) {
    return lang === "vi"
      ? "Vui lòng nhập mã phiếu khám hoặc mã tra cứu."
      : "Please enter an appointment code or lookup code.";
  }
  if (trimmed.length < 4) {
    return lang === "vi"
      ? "Mã tra cứu không hợp lệ (tối thiểu 4 ký tự)."
      : "Lookup code is too short (min 4 characters).";
  }
  return null;
}

/**
 * Lấy mã hồ sơ từ chuỗi người dùng dán: nhận cả link đầy đủ (/ho-so/… hoặc /so-kham/…) và bỏ ký tự
 * dính ở hai đầu như dấu "." hay ")" khi chép từ email/tin nhắn. Mã hợp lệ chỉ gồm [A-Za-z0-9_-].
 */
export function normalizeMedicalBookCode(input: string): string {
  const trimmed = input.trim();
  const fromLink = trimmed.match(/\/(?:ho-so|so-kham)\/([^/?#\s]+)/);
  return (fromLink ? fromLink[1] : trimmed).replace(
    /^[^A-Za-z0-9_-]+|[^A-Za-z0-9_-]+$/g,
    "",
  );
}

/**
 * Validates a patient record code: "BN" + 8 characters (e.g. BN7KQ4M9XA, any case),
 * or the 43-character token of a record QR / old medical book link.
 */
export function validateMedicalBookCode(code: string, lang: Lang): string | null {
  const trimmed = normalizeMedicalBookCode(code);
  if (!trimmed) {
    return lang === "vi"
      ? "Vui lòng nhập mã người bệnh (BN…)."
      : "Please enter a patient record code (BN…).";
  }
  if (!/^BN[2-9A-HJ-NP-Z]{8}$/i.test(trimmed) && !/^[A-Za-z0-9_-]{43}$/.test(trimmed)) {
    return lang === "vi"
      ? "Mã không hợp lệ: nhập mã người bệnh gồm BN và 8 ký tự (ví dụ BN7KQ4M9XA), hoặc dán nguyên link hồ sơ / sổ khám."
      : "Invalid code: enter a patient record code, BN followed by 8 characters (e.g. BN7KQ4M9XA), or paste the full record / medical book link.";
  }
  return null;
}

/**
 * Validates last 4 digits of phone number for verification unlock.
 */
export function validatePhoneLast4(digits: string, lang: Lang): string | null {
  const trimmed = digits.trim();
  if (!trimmed) {
    return lang === "vi"
      ? "Vui lòng nhập 4 số cuối số điện thoại."
      : "Please enter the last 4 digits of your phone number.";
  }
  if (!/^\d{4}$/.test(trimmed)) {
    return lang === "vi"
      ? "Vui lòng nhập chính xác 4 chữ số."
      : "Must be exactly 4 digits.";
  }
  return null;
}
