import type { TrangThaiLichHen } from "@/types/common.type";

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

/** Câu giải thích vì sao một lượt khám không có kết quả, theo trạng thái của nó. */
export function noResultReason(trangThai: TrangThaiLichHen, vi: boolean): string {
  switch (trangThai) {
    case "DA_HUY":
    case "BI_TU_CHOI":
    case "QUAN_TRI_HUY":
    case "DA_HUY_DO_DOI_LICH":
      return vi
        ? "Lượt khám đã bị hủy nên không có kết quả khám."
        : "This visit was cancelled, so there is no result.";
    case "KHONG_DEN":
      return vi
        ? "Bệnh nhân không đến khám nên không có kết quả khám."
        : "The patient did not attend, so there is no result.";
    case "CHO_XAC_NHAN":
    case "DA_XAC_NHAN":
      return vi
        ? "Lượt khám này chưa được khám."
        : "This visit has not been examined yet.";
    case "DA_HOAN_THANH":
    case "DA_KHAM":
      return vi
        ? "Lượt khám đã kết thúc nhưng bác sĩ chưa ghi kết quả."
        : "The visit ended but no result was recorded.";
    default: {
      const unhandled: never = trangThai;
      return unhandled;
    }
  }
}
