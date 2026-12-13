import type {
  GioiTinh,
  KenhDatLich,
  LoaiNguoiThucHien,
  QuanHeGiamHo,
  SuKienLichHen,
  TrangThaiLichHen,
} from "@/types/common.type";
import type {
  LichHenQuanTriResponse,
  SoLichHenTheoTrangThai,
} from "@/types/booking.type";

interface BilingualLabel {
  vi: string;
  en: string;
}

export type AppointmentBucket =
  | "all"
  | "pending"
  | "completed"
  | "cancelled"
  | "noshow";

/**
 * Status buckets of the admin appointment list (DOANTOTNGH-32 Agreements).
 * A past DA_XAC_NHAN stays in Pending: the day-closing job turns it into KHONG_DEN.
 */
export const APPOINTMENT_BUCKETS: (BilingualLabel & {
  id: AppointmentBucket;
  /** Empty = every status */
  statuses: TrangThaiLichHen[];
})[] = [
  { id: "all", vi: "Tất cả", en: "All", statuses: [] },
  { id: "pending", vi: "Chờ khám", en: "Pending", statuses: ["DA_XAC_NHAN"] },
  {
    id: "completed",
    vi: "Đã khám",
    en: "Completed",
    statuses: ["DA_HOAN_THANH"],
  },
  {
    id: "cancelled",
    vi: "Đã hủy",
    en: "Cancelled",
    statuses: ["DA_HUY", "DA_HUY_DO_DOI_LICH", "QUAN_TRI_HUY", "BI_TU_CHOI"],
  },
  { id: "noshow", vi: "Không đến", en: "No-show", statuses: ["KHONG_DEN"] },
];

export const isAppointmentBucket = (
  value: string | null,
): value is AppointmentBucket =>
  APPOINTMENT_BUCKETS.some((bucket) => bucket.id === value);

/** Sums the bucket's statuses; "all" sums every value. */
export function bucketCount(
  counts: SoLichHenTheoTrangThai,
  bucket: AppointmentBucket,
): number {
  const statuses =
    APPOINTMENT_BUCKETS.find((item) => item.id === bucket)?.statuses ?? [];
  if (statuses.length === 0) {
    return Object.values(counts).reduce((sum, value) => sum + (value ?? 0), 0);
  }
  return statuses.reduce((sum, status) => sum + (counts[status] ?? 0), 0);
}

const SKY = "bg-sky-50 text-sky-700 border-sky-200";
const EMERALD = "bg-emerald-50 text-emerald-700 border-emerald-200";
const SLATE = "bg-slate-100 text-slate-600 border-slate-200";
const ROSE = "bg-rose-50 text-rose-700 border-rose-200";
const AMBER = "bg-amber-50 text-amber-800 border-amber-200";

/** CHO_XAC_NHAN and DA_KHAM are legacy FE values, kept so the Record compiles. */
export const STATUS_LABELS: Record<
  TrangThaiLichHen,
  BilingualLabel & { className: string }
> = {
  DA_XAC_NHAN: { vi: "Đã xác nhận", en: "Confirmed", className: SKY },
  DA_HOAN_THANH: { vi: "Đã khám", en: "Completed", className: EMERALD },
  DA_HUY: { vi: "Bệnh nhân hủy", en: "Cancelled by patient", className: SLATE },
  DA_HUY_DO_DOI_LICH: { vi: "Đã đổi lịch", en: "Rescheduled", className: SLATE },
  QUAN_TRI_HUY: { vi: "Quản trị hủy", en: "Cancelled by admin", className: ROSE },
  BI_TU_CHOI: { vi: "Bác sĩ hủy", en: "Cancelled by doctor", className: ROSE },
  KHONG_DEN: { vi: "Không đến", en: "No-show", className: AMBER },
  CHO_XAC_NHAN: {
    vi: "Chờ xác nhận",
    en: "Awaiting confirmation",
    className: SKY,
  },
  DA_KHAM: { vi: "Đã khám", en: "Examined", className: EMERALD },
};

export const CHANNEL_LABELS: Record<KenhDatLich, BilingualLabel> = {
  KHACH: { vi: "Khách vãng lai", en: "Guest" },
  TAI_KHOAN: { vi: "Tài khoản bệnh nhân", en: "Patient account" },
  HOTLINE: { vi: "Tổng đài / quầy", en: "Hotline / desk" },
};

export const isKenhDatLich = (value: string | null): value is KenhDatLich =>
  value !== null && value in CHANNEL_LABELS;

export const SEX_LABELS: Record<GioiTinh, BilingualLabel> = {
  NAM: { vi: "Nam", en: "Male" },
  NU: { vi: "Nữ", en: "Female" },
  KHAC: { vi: "Khác", en: "Other" },
};

export const RELATION_LABELS: Record<QuanHeGiamHo, BilingualLabel> = {
  CHA: { vi: "Cha", en: "Father" },
  ME: { vi: "Mẹ", en: "Mother" },
  NGUOI_GIAM_HO_HOP_PHAP: { vi: "Người giám hộ hợp pháp", en: "Legal guardian" },
  KHAC: { vi: "Khác", en: "Other" },
};

export const EVENT_LABELS: Record<SuKienLichHen, BilingualLabel> = {
  DAT_LICH: { vi: "Đặt lịch", en: "Booked" },
  DOI_LICH: { vi: "Đổi lịch", en: "Rescheduled" },
  HUY: { vi: "Hủy lịch", en: "Cancelled" },
  CA_BI_HUY: { vi: "Ca khám bị hủy", en: "Shift cancelled" },
  DOI_BAC_SI: { vi: "Đổi bác sĩ", en: "Doctor changed" },
  CA_THAY_DOI: { vi: "Ca khám thay đổi", en: "Shift changed" },
  CA_KHOI_PHUC: { vi: "Ca khám được khôi phục", en: "Shift restored" },
  CAP_LAI_LIEN_KET: { vi: "Cấp lại liên kết", en: "Link reissued" },
};

export const ACTOR_LABELS: Record<LoaiNguoiThucHien, BilingualLabel> = {
  KHACH: { vi: "Khách", en: "Guest" },
  TAI_KHOAN: { vi: "Bệnh nhân", en: "Patient" },
  BAC_SI: { vi: "Bác sĩ", en: "Doctor" },
  QUAN_TRI_VIEN: { vi: "Quản trị viên", en: "Admin" },
};

/**
 * Whether the admin may still cancel or reschedule. Mirrors conTruocGioKham in
 * QuanTriLichHenServiceImpl, which compares against the slot start (gioBatDauKhung);
 * the backend still enforces it.
 */
export const canAdminChange = (
  row: Pick<LichHenQuanTriResponse, "trangThai" | "canDoiLich" | "gioBatDauKhung">,
  now: Date = new Date(),
) =>
  row.trangThai === "DA_XAC_NHAN" &&
  (row.canDoiLich || new Date(row.gioBatDauKhung) > now);

/** LocalDateTime "2026-12-04T08:00:00" → "08:00" */
export const timeOf = (value: string) => value.slice(11, 16);
