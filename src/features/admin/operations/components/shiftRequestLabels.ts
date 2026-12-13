import type { LoaiYeuCauDoiLich, TrangThaiYeuCau } from "@/types/booking.type";

/** Status chips of the admin request tab; QUA_HAN_DUYET = waiting but past approval date. */
export type ShiftRequestStatusFilter = TrangThaiYeuCau | "ALL" | "QUA_HAN_DUYET";
export type ShiftRequestTypeFilter = "ALL" | LoaiYeuCauDoiLich;

interface ShiftRequestLabel {
  vi: string;
  en: string;
  className: string;
}

export const REQUEST_TYPE_TAG: Record<LoaiYeuCauDoiLich, ShiftRequestLabel> = {
  XIN_NGHI: {
    vi: "Xin nghỉ",
    en: "Leave",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  DOI_CA: {
    vi: "Đổi ca",
    en: "Shift swap",
    className: "bg-purple-50 text-purple-800 border-purple-200",
  },
  NHUONG_CA: {
    vi: "Nhường ca",
    en: "Handover",
    className: "bg-sky-50 text-sky-800 border-sky-200",
  },
};

export const REQUEST_STATUS_PILL: Record<TrangThaiYeuCau, ShiftRequestLabel> = {
  CHO_DUYET: {
    vi: "Chờ duyệt",
    en: "Pending",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  CHO_DONG_Y: {
    vi: "Chờ đồng nghiệp",
    en: "Awaiting colleague",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  DA_DUYET: {
    vi: "Đã duyệt",
    en: "Approved",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  TU_CHOI: {
    vi: "Đã từ chối",
    en: "Rejected",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  DA_RUT: {
    vi: "Đã rút",
    en: "Withdrawn",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
  DONG_NGHIEP_TU_CHOI: {
    vi: "Đồng nghiệp từ chối",
    en: "Colleague declined",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};
