import { getTodayString } from "@/hooks/useConsultation";
import type { TrangThaiHangDoi } from "@/types/booking.type";
import type { TrangThaiLichHen } from "@/types/common.type";
import type { LichHenTrongNgayItem } from "@/types/consultation.type";

export const TRANG_THAI_LABELS: Record<
  TrangThaiLichHen,
  { vi: string; en: string; color: string }
> = {
  CHO_XAC_NHAN: {
    vi: "Chờ xác nhận",
    en: "Pending",
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  DA_XAC_NHAN: {
    vi: "Đã xác nhận",
    en: "Confirmed",
    color: "bg-teal-50 text-teal-700 border-teal-200",
  },
  DA_HOAN_THANH: {
    vi: "Đã hoàn thành",
    en: "Completed",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  BI_TU_CHOI: {
    vi: "Bác sĩ đã hủy",
    en: "Cancelled by Doctor",
    color: "bg-rose-50 text-rose-700 border-rose-200",
  },
  DA_HUY: {
    vi: "Bệnh nhân đã hủy",
    en: "Cancelled by Patient",
    color: "bg-slate-100 text-slate-600 border-slate-200",
  },
  DA_HUY_DO_DOI_LICH: {
    vi: "Đã đổi ca khác",
    en: "Rescheduled",
    color: "bg-slate-100 text-slate-500 border-slate-200",
  },
  QUAN_TRI_HUY: {
    vi: "Quản trị đã hủy",
    en: "Cancelled by Admin",
    color: "bg-rose-50 text-rose-700 border-rose-200",
  },
  KHONG_DEN: {
    vi: "Không đến",
    en: "No Show",
    color: "bg-purple-50 text-purple-700 border-purple-200",
  },
  DA_KHAM: {
    vi: "Đã khám",
    en: "Examined",
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
};

/** Nhãn trạng thái trong hàng đợi khám (badge và tab của danh sách bệnh nhân trong ngày). */
export const TRANG_THAI_HANG_DOI_LABELS: Record<
  TrangThaiHangDoi,
  { vi: string; en: string; color: string }
> = {
  CHO_KHAM: {
    vi: "Chờ khám",
    en: "Waiting",
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  DANG_KHAM: {
    vi: "Đang khám",
    en: "In consultation",
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  VANG_MAT: {
    vi: "Vắng mặt",
    en: "Absent",
    color: "bg-purple-50 text-purple-700 border-purple-200",
  },
  DA_KHAM: {
    vi: "Đã khám xong",
    en: "Done",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

/** Lịch hẹn chờ đổi lịch vì ca khám bị hủy: vẫn hiện trong danh sách nhưng không khám được. */
export const CHO_DOI_LICH_LABEL = {
  vi: "Chờ đổi lịch",
  en: "Awaiting reschedule",
  color: "bg-orange-50 text-orange-700 border-orange-200",
};

/** Lịch hẹn đang trong hàng đợi hôm nay: các thao tác hàng đợi (gọi khám, vắng mặt, đưa lại hàng đợi) áp dụng được. */
export const isInTodayQueue = (p: LichHenTrongNgayItem): boolean =>
  p.trangThai === "DA_XAC_NHAN" &&
  !p.canDoiLich &&
  p.trangThaiHangDoi !== null &&
  p.gioKhamDuKien.slice(0, 10) === getTodayString();
