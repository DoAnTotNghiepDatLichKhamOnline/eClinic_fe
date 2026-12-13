import type { QuanHeGiamHo } from "@/types/common.type";
import type { Lang } from "@/types/i18n";

const NHAN_QUAN_HE: Record<QuanHeGiamHo, { vi: string; en: string }> = {
  CHA: { vi: "Cha / Bố", en: "Father" },
  ME: { vi: "Mẹ", en: "Mother" },
  NGUOI_GIAM_HO_HOP_PHAP: { vi: "Người giám hộ hợp pháp", en: "Legal guardian" },
  KHAC: { vi: "Khác (Ông/Bà/Anh/Chị)", en: "Other relative" },
};

/** Nhãn quan hệ của người giám hộ với người khám; null khi không có. */
export const nhanQuanHeGiamHo = (quanHe: QuanHeGiamHo | null | undefined, lang: Lang) =>
  quanHe ? NHAN_QUAN_HE[quanHe][lang === "vi" ? "vi" : "en"] : null;
