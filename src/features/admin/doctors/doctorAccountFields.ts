import type {
  BacSiQuanTriResponse,
  HoSoBacSiQuanTriResponse,
  ThemBacSiRequest,
} from "@/types/catalog.type";
import type { ApiResponse } from "@/types/common.type";
import { getApiErrorMessage, getApiFieldErrors } from "@/utils/apiError";
import { PROFILE_FIELDS, type ProfileFieldName } from "./doctorProfileFields";

/** The login fields of "Add doctor"; the profile fields come from `doctorProfileFields.ts`. */
export interface AccountFieldsValue
  extends Pick<ThemBacSiRequest, "hoTen" | "email" | "soDienThoai" | "soGiayPhep"> {
  /** null until a specialty is chosen; validation reports it before anything is sent. */
  idChuyenKhoa: number | null;
}
export type AccountFieldName = keyof AccountFieldsValue;
export type CreateDoctorErrors = Partial<Record<AccountFieldName | ProfileFieldName, string>>;

export interface AccountFieldDef {
  name: AccountFieldName;
  label: { vi: string; en: string };
  required: boolean;
}

/** In form order, which is also the order focus goes to on a failed submit. */
export const ACCOUNT_FIELDS: AccountFieldDef[] = [
  { name: "hoTen", label: { vi: "Họ và tên", en: "Full name" }, required: true },
  { name: "email", label: { vi: "Email", en: "Email" }, required: true },
  { name: "soDienThoai", label: { vi: "Số điện thoại", en: "Phone" }, required: false },
  { name: "idChuyenKhoa", label: { vi: "Chuyên khoa", en: "Specialty" }, required: true },
  { name: "soGiayPhep", label: { vi: "Số giấy phép hành nghề", en: "License number" }, required: false },
];

/** `ThemBacSiRequest.java` limits. */
const MAX_NAME = 150;
const MAX_EMAIL = 255;
const MAX_LICENSE = 50;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;
const PHONE_PATTERN = /^0\d{9}$/;

export function readAccountFields(form: FormData): AccountFieldsValue {
  const text = (name: AccountFieldName) => String(form.get(name) ?? "").trim() || null;
  const specialty = text("idChuyenKhoa");
  return {
    hoTen: text("hoTen") ?? "",
    email: text("email") ?? "",
    soDienThoai: text("soDienThoai"),
    idChuyenKhoa: specialty === null ? null : Number(specialty),
    soGiayPhep: text("soGiayPhep"),
  };
}

const tooLong = (max: number, length: number, vi: boolean) =>
  vi ? `Tối đa ${max} ký tự (đang có ${length}).` : `Up to ${max} characters (now ${length}).`;

/** The checks of `ThemBacSiRequest.java`, run before sending so errors sit next to their fields. */
export function validateAccountFields(value: AccountFieldsValue, vi: boolean): CreateDoctorErrors {
  const errors: CreateDoctorErrors = {};

  if (!value.hoTen) errors.hoTen = vi ? "Nhập họ và tên bác sĩ." : "Enter the doctor's full name.";
  else if (value.hoTen.length > MAX_NAME) errors.hoTen = tooLong(MAX_NAME, value.hoTen.length, vi);

  if (!value.email) errors.email = vi ? "Nhập email đăng nhập." : "Enter the login email.";
  else if (!EMAIL_PATTERN.test(value.email))
    errors.email = vi ? "Email chưa đúng dạng, ví dụ ten@eclinic.vn." : "Enter an email like name@eclinic.vn.";
  else if (value.email.length > MAX_EMAIL) errors.email = tooLong(MAX_EMAIL, value.email.length, vi);

  if (value.soDienThoai && !PHONE_PATTERN.test(value.soDienThoai))
    errors.soDienThoai = vi
      ? "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0."
      : "The phone number has 10 digits and starts with 0.";

  if (value.idChuyenKhoa === null) errors.idChuyenKhoa = vi ? "Chọn chuyên khoa." : "Choose a specialty.";

  if (value.soGiayPhep && value.soGiayPhep.length > MAX_LICENSE)
    errors.soGiayPhep = tooLong(MAX_LICENSE, value.soGiayPhep.length, vi);

  return errors;
}

/** Backend conflicts that belong to one field of the form. */
const CONFLICT_FIELD: Readonly<Record<string, AccountFieldName>> = {
  EMAIL_DA_TON_TAI: "email",
  SO_DIEN_THOAI_DA_TON_TAI: "soDienThoai",
  SO_GIAY_PHEP_DA_TON_TAI: "soGiayPhep",
};

const KNOWN_FIELDS = new Set<string>([
  ...ACCOUNT_FIELDS.map((field) => field.name),
  ...PROFILE_FIELDS.map((field) => field.name),
]);

/**
 * Splits a failed create between the form's fields and one message for the rest.
 * `message` is null when every problem has a field to sit under.
 */
export function mapCreateDoctorError(
  cause: unknown,
  vi: boolean,
): { fieldErrors: CreateDoctorErrors; message: string | null } {
  const fallback = vi ? "Không tạo được bác sĩ. Vui lòng thử lại." : "Could not create the doctor. Please try again.";
  const text = getApiErrorMessage(cause, fallback);
  const code = (cause as { response?: { data?: ApiResponse<unknown> } } | null)?.response?.data?.maLoi;

  const conflictField = code ? CONFLICT_FIELD[code] : undefined;
  if (conflictField) return { fieldErrors: { [conflictField]: text }, message: null };

  const fieldErrors: CreateDoctorErrors = {};
  const unmapped: string[] = [];
  for (const item of getApiFieldErrors(cause)) {
    // "chungChi[20].<list element>" → "chungChi"
    const name = item.truong.replace(/\[\d+\].*$/, "");
    if (KNOWN_FIELDS.has(name)) fieldErrors[name as AccountFieldName | ProfileFieldName] ??= item.thongDiep;
    else unmapped.push(item.thongDiep);
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  if (hasFieldErrors && unmapped.length === 0) return { fieldErrors, message: null };
  return { fieldErrors, message: unmapped.length > 0 ? unmapped.join(" ") : text };
}

/** The directory row of a doctor that was just created, to open its profile before the list refetches. */
export const toDirectoryRow = (profile: HoSoBacSiQuanTriResponse): BacSiQuanTriResponse => ({
  id: profile.id,
  maBacSi: profile.maBacSi,
  hoTen: profile.hoTen,
  email: profile.email,
  soDienThoai: profile.soDienThoai,
  anhDaiDien: profile.anhDaiDien,
  hocVi: profile.hocVi,
  chucVu: profile.chucVu,
  soGiayPhep: profile.soGiayPhep,
  idChuyenKhoa: profile.idChuyenKhoa,
  tenChuyenKhoa: profile.tenChuyenKhoa,
  soLuotDaKham: 0,
  trangThai: profile.trangThai,
  trangThaiTaiKhoan: profile.trangThaiTaiKhoan,
  phaiDoiMatKhau: profile.phaiDoiMatKhau,
  // A just-created doctor is active, with no shifts yet
  soCaSapToi: 0,
  ngungCongTacChuaXong: false,
});
