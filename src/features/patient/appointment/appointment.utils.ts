import type { LucideIcon } from "lucide-react";
import {
  Baby,
  Stethoscope,
  HeartPulse,
  Droplet,
  Eye,
  Bone,
  Brain,
  Sparkles,
  Activity,
} from "lucide-react";
import type { AppointmentFormValues } from "./appointment.types";

/** Booking lookup code printed on the slip and in emails (ECL-yyyyMMdd-nnnn); surrounding spaces allowed. */
export const ECL_CODE_PATTERN = /^\s*ECL-\d{8}-\d{4}\s*$/i;

/** What a scanned QR code on a ticket, record or confirmation email points to. */
export type LookupQrTarget =
  | { kind: "ticket"; token: string }
  | { kind: "record"; path: string }
  | { kind: "booking-code"; code: string }
  | { kind: "unknown" };

const LINK_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const PATIENT_CODE_PATTERN = /^BN[2-9A-HJ-NP-Z]{8}$/i;
const LOOKUP_PATH_PATTERN = /\/(phieu-kham|ho-so|so-kham)\/([A-Za-z0-9_-]+)/;

/**
 * Reads a decoded QR text. Only the `/phieu-kham|ho-so|so-kham/<code>` path is used, never the host,
 * so callers navigate inside the app and a QR code can never redirect to another site.
 */
export function parseLookupQr(text: string): LookupQrTarget {
  const value = text.trim();
  const match = LOOKUP_PATH_PATTERN.exec(value);
  if (match) {
    const [, segment, code] = match;
    if (segment === "phieu-kham") {
      return LINK_TOKEN_PATTERN.test(code) ? { kind: "ticket", token: code } : { kind: "unknown" };
    }
    const isRecordCode =
      LINK_TOKEN_PATTERN.test(code) || (segment === "ho-so" && PATIENT_CODE_PATTERN.test(code));
    return isRecordCode ? { kind: "record", path: `/${segment}/${code}` } : { kind: "unknown" };
  }
  if (LINK_TOKEN_PATTERN.test(value)) return { kind: "ticket", token: value };
  if (ECL_CODE_PATTERN.test(value)) return { kind: "booking-code", code: value.toUpperCase() };
  return { kind: "unknown" };
}

/**
 * Phán đoán chuyên khoa có phải là Nhi khoa hay không
 */
export function isSpecialtyPediatric(name?: string | null): boolean {
  if (!name) return false;
  const lower = name.toLowerCase();
  return lower.includes("nhi") || lower.includes("pediatric");
}

/**
 * Icon đại diện cho chuyên khoa dựa theo tên
 */
export function getSpecialtyIcon(name?: string | null): LucideIcon {
  if (!name) return Stethoscope;
  const lower = name.toLowerCase();
  if (lower.includes("nhi") || lower.includes("pediatric")) return Baby;
  if (lower.includes("tim") || lower.includes("cardio")) return HeartPulse;
  if (lower.includes("da") || lower.includes("derma")) return Droplet;
  if (lower.includes("mắt") || lower.includes("ophthal")) return Eye;
  if (lower.includes("khớp") || lower.includes("xương") || lower.includes("ortho")) return Bone;
  if (lower.includes("thần kinh") || lower.includes("neuro")) return Brain;
  if (lower.includes("tai mũi họng") || lower.includes("ent")) return Sparkles;
  if (lower.includes("nội") || lower.includes("general")) return Stethoscope;
  return Activity;
}

export interface BookingDay {
  dateStr: string;
  dayNameVi: string;
  dayNameEn: string;
  displayDate: string;
  isToday: boolean;
}

const VI_DAY_NAMES = [
  "Chủ nhật",
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
];
const EN_DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDateKey(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Thẻ chọn ngày cho 1 ngày "YYYY-MM-DD" (giờ địa phương): thứ + dd/MM, hôm nay ghi "Hôm nay"
 */
export function getBookingDay(dateStr: string): BookingDay {
  const [yyyy, mm, dd] = dateStr.split("-");
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  const isToday = dateStr === toDateKey(new Date());
  return {
    dateStr,
    dayNameVi: isToday ? "Hôm nay" : VI_DAY_NAMES[d.getDay()],
    dayNameEn: isToday ? "Today" : EN_DAY_NAMES[d.getDay()],
    displayDate: `${dd}/${mm}`,
    isToday,
  };
}

/**
 * Tạo danh sách ngày sắp tới để chọn nhanh (mặc định 7 ngày tới)
 */
export function getUpcomingBookingDays(numDays = 7) {
  const today = new Date();
  return Array.from({ length: numDays }, (_, i) =>
    getBookingDay(
      toDateKey(
        new Date(today.getFullYear(), today.getMonth(), today.getDate() + i),
      ),
    ),
  );
}

/**
 * Tính số tuổi tính đến thời điểm khám (năm)
 */
export function calculateAgeInYears(dobString?: string, atDateString?: string): number {
  if (!dobString) return 0;
  const dob = new Date(dobString);
  if (isNaN(dob.getTime())) return 0;

  const compareDate = atDateString ? new Date(atDateString) : new Date();
  let years = compareDate.getFullYear() - dob.getFullYear();
  const m = compareDate.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && compareDate.getDate() < dob.getDate())) {
    years--;
  }
  return Math.max(0, years);
}

/**
 * Tính tuổi dạng chuỗi hiển thị thân thiện người dùng
 */
export function calculateAge(dobString?: string, lang: "vi" | "en" = "vi"): string {
  if (!dobString) return "";
  const dob = new Date(dobString);
  if (isNaN(dob.getTime())) return "";
  const today = new Date();

  dob.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  if (dob > today) {
    return lang === "vi"
      ? "Ngày sinh không thể ở tương lai"
      : "Birth date cannot be in the future";
  }

  let years = today.getFullYear() - dob.getFullYear();
  let months = today.getMonth() - dob.getMonth();
  let days = today.getDate() - dob.getDate();

  if (days < 0) {
    months--;
  }
  if (months < 0) {
    years--;
    months += 12;
  }

  if (years === 0) {
    if (months === 0) {
      const diffTime = Math.abs(today.getTime() - dob.getTime());
      const diffDays = Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
      return lang === "vi" ? `${diffDays} ngày tuổi` : `${diffDays} days old`;
    }
    return lang === "vi" ? `${months} tháng tuổi` : `${months} months old`;
  }

  if (years < 3 && months > 0) {
    return lang === "vi"
      ? `${years} tuổi ${months} tháng`
      : `${years} yrs ${months} mos`;
  }

  return lang === "vi" ? `${years} tuổi` : `${years} years old`;
}

/**
 * Định dạng thời gian từ ISO string (YYYY-MM-DDTHH:mm:ss) sang HH:mm - HH:mm
 */
export function formatSlotRange(startIso: string, endIso?: string): string {
  try {
    const startTime = startIso.includes("T")
      ? startIso.split("T")[1].slice(0, 5)
      : startIso.slice(0, 5);

    if (!endIso) {
      return startTime;
    }

    const endTime = endIso.includes("T")
      ? endIso.split("T")[1].slice(0, 5)
      : endIso.slice(0, 5);

    return `${startTime} - ${endTime}`;
  } catch {
    return startIso;
  }
}

export type ServiceTimeParams = Pick<
  AppointmentFormValues,
  | "specialtyId"
  | "doctorId"
  | "slotId"
  | "slotTime"
  | "gioBatDauKhung"
  | "idLichLamViec"
> & { date?: string };

/**
 * Đọc chuyên khoa, bác sĩ, ngày và khung giờ từ query string (link gợi ý của chatbot).
 * Trả về null khi URL không có idChuyenKhoa lẫn idBacSi.
 */
export function readServiceTimeParams(search: string): ServiceTimeParams | null {
  const params = new URLSearchParams(search);
  const specialtyId = params.get("idChuyenKhoa") || "";
  const doctorId = params.get("idBacSi") || "";
  if (!specialtyId && !doctorId) return null;

  const shiftId = params.get("idLichLamViec");
  const slotStart = params.get("gioBatDauKhung") || "";
  const slotEnd = params.get("gioKetThucKhung") || "";

  return {
    specialtyId,
    doctorId,
    date: params.get("ngay") || undefined,
    slotId: slotStart
      ? shiftId
        ? `${shiftId}-${slotStart}`
        : `gop-${slotStart}`
      : "",
    slotTime: slotStart ? formatSlotRange(slotStart, slotEnd || undefined) : "",
    gioBatDauKhung: slotStart,
    idLichLamViec: slotStart && shiftId ? Number(shiftId) : undefined,
  };
}

/** Đặt lịch từ một lịch hẹn cũ: tái khám (lượt đã khám) hoặc đặt lại (lịch không đến). */
export type VisitPrefillKind = "followup" | "rebook";

export interface VisitBookingPathParams {
  kind: VisitPrefillKind;
  /** Token maPhieuKham (43 ký tự) của lịch hẹn gốc, không phải mã ECL. */
  maPhieuKham: string;
  idBacSi?: number | string | null;
  idChuyenKhoa?: number | string | null;
  /** Ngày khám mong muốn YYYY-MM-DD. */
  ngay?: string | null;
  /** Giờ bắt đầu mong muốn HH:mm. */
  gio?: string | null;
  /** Lấy ngày trống gần nhất của bác sĩ thay cho ngày hẹn tái khám. */
  nearestDay?: boolean;
}

/**
 * Link trang đặt lịch điền sẵn theo lịch hẹn cũ:
 * /appointment?(followup|rebook)=<maPhieuKham>[&idBacSi][&idChuyenKhoa][&ngay][&gio][&somNhat=1]
 */
export function buildVisitBookingPath({
  kind,
  maPhieuKham,
  idBacSi,
  idChuyenKhoa,
  ngay,
  gio,
  nearestDay,
}: VisitBookingPathParams): string {
  const params = new URLSearchParams();
  params.set(kind, maPhieuKham);
  const optional: [string, unknown][] = [
    ["idBacSi", idBacSi],
    ["idChuyenKhoa", idChuyenKhoa],
    ["ngay", ngay],
    ["gio", gio],
  ];
  optional.forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value) !== "") {
      params.set(key, String(value));
    }
  });
  if (nearestDay) params.set("somNhat", "1");
  return `/appointment?${params.toString()}`;
}

export interface VisitPrefillParams {
  kind: VisitPrefillKind;
  maPhieuKham: string;
  /** Giờ mong muốn HH:mm, "" khi không có hoặc sai định dạng. */
  preferredTime: string;
  /** Ngày mong muốn YYYY-MM-DD, "" khi không có hoặc sai định dạng. */
  date: string;
  nearestDay: boolean;
}

/**
 * Đọc marker followup= / rebook= của link đặt lịch theo lịch hẹn cũ; followup thắng khi có cả hai.
 * Trả về null khi URL không có marker nào.
 */
export function readVisitPrefillParams(search: string): VisitPrefillParams | null {
  const params = new URLSearchParams(search);
  const followup = params.get("followup")?.trim() || "";
  const rebook = params.get("rebook")?.trim() || "";
  if (!followup && !rebook) return null;
  const kind: VisitPrefillKind = followup ? "followup" : "rebook";
  const gio = params.get("gio") || "";
  const ngay = params.get("ngay") || "";
  return {
    kind,
    maPhieuKham: followup || rebook,
    preferredTime: /^\d{2}:\d{2}$/.test(gio) ? gio : "",
    date: /^\d{4}-\d{2}-\d{2}$/.test(ngay) ? ngay : "",
    nearestDay: kind === "rebook" || params.get("somNhat") === "1",
  };
}

/**
 * Định dạng số điện thoại tách khoảng trắng dễ đọc (0912 345 678)
 */
export function formatPhoneNumber(value?: string | null): string {
  if (!value) return "";
  const digits = value.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 10)}`;
}

/**
 * Họ tên ở dạng so sánh: bỏ dấu tiếng Việt, đ -> d, chữ thường, gộp khoảng trắng (như ChuanHoaTen.khongDau ở backend)
 */
export function normalizeName(value?: string | null): string {
  return (value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

/**
 * Hai họ tên là một khi không xét dấu, hoa/thường và khoảng trắng thừa
 */
export function isSameName(a?: string | null, b?: string | null): boolean {
  const left = normalizeName(a);
  return left !== "" && left === normalizeName(b);
}

/**
 * Định dạng số CCCD tách khoảng trắng dễ đọc (0792 0100 1234)
 */
export function formatCccdNumber(value?: string | null): string {
  if (!value) return "";
  const digits = value.replace(/\D/g, "").slice(0, 12);
  if (digits.length <= 4) return digits;
  if (digits.length <= 8) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
}

/**
 * Tự động chèn dấu gạch chéo khi gõ ngày sinh (15081995 -> 15/08/1995)
 */
export function formatDobInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

/**
 * Chuyển đổi chuỗi DD/MM/YYYY hợp lệ sang ISO YYYY-MM-DD, nếu chưa đủ/không hợp lệ trả về null
 */
export function parseDobToIso(dobDisplay: string): string | null {
  const parts = dobDisplay.trim().split("/");
  if (parts.length !== 3) return null;
  const day = Number(parts[0]);
  const month = Number(parts[1]);
  const year = Number(parts[2]);

  if (!day || !month || !year || parts[2].length !== 4) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) return null;

  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  const yyyy = String(year);
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Chuyển đổi ISO YYYY-MM-DD sang DD/MM/YYYY hiển thị
 */
export function formatIsoToDob(isoDate?: string | null): string {
  if (!isoDate || !isoDate.includes("-")) return isoDate || "";
  const parts = isoDate.split("-");
  if (parts.length < 3) return isoDate;
  return `${parts[2].slice(0, 2)}/${parts[1]}/${parts[0]}`;
}

