import type { HanhDongDanhGia, TrangThaiTheoDoiDanhGia } from "@/types/booking.type";

/** Same pill as the doctor-status chip in the Bác sĩ tab. */
export const CHIP_BASE =
  "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold border";

export const CHIP_SLATE = "bg-slate-100 text-slate-600 border-slate-200";
export const CHIP_EMERALD = "bg-emerald-50 text-emerald-700 border-emerald-200";

/** Follow-up statuses in workflow order, for selects and the status picker. */
export const FOLLOW_UP_STATUSES: TrangThaiTheoDoiDanhGia[] = [
  "CHUA_XU_LY",
  "DA_LIEN_HE",
  "DA_XU_LY",
];

export const FOLLOW_UP_LABELS: Record<
  TrangThaiTheoDoiDanhGia,
  { vi: string; en: string; chip: string }
> = {
  CHUA_XU_LY: {
    vi: "Chưa xử lý",
    en: "Not handled",
    chip: "bg-rose-50 text-rose-700 border-rose-200",
  },
  DA_LIEN_HE: {
    vi: "Đã liên hệ",
    en: "Contacted",
    chip: "bg-amber-50 text-amber-800 border-amber-200",
  },
  DA_XU_LY: {
    vi: "Đã xử lý",
    en: "Resolved",
    chip: CHIP_EMERALD,
  },
};

export const followUpLabel = (status: string | null, vi: boolean) => {
  const entry = status ? FOLLOW_UP_LABELS[status as TrangThaiTheoDoiDanhGia] : undefined;
  return entry ? (vi ? entry.vi : entry.en) : (status ?? "—");
};

export const ACTION_LABELS: Record<HanhDongDanhGia, { vi: string; en: string }> = {
  AN: { vi: "Ẩn đánh giá", en: "Hidden" },
  HIEN_LAI: { vi: "Hiện lại", en: "Unhidden" },
  THEO_DOI: { vi: "Cập nhật theo dõi", en: "Follow-up updated" },
};

/**
 * When hiding is allowed: content grounds only, never the rating itself (sentiment-neutral,
 * as in the FTC review-suppression rule).
 */
export const HIDE_GROUNDS_VI =
  "Chỉ ẩn khi nội dung vi phạm: lộ thông tin cá nhân, lời lẽ xúc phạm hoặc quấy rối, spam hoặc quảng cáo, không liên quan tới lượt khám, hoặc rõ ràng sai sự thật. Không ẩn chỉ vì đánh giá thấp.";
export const HIDE_GROUNDS_EN =
  "Hide only content that breaks the rules: personal information, abusive or harassing language, spam or ads, content unrelated to the visit, or something clearly false. Never hide a review only because it is negative.";
