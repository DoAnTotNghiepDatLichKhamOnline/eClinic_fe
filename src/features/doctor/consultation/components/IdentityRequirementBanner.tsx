import { AlertTriangle, Info } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { DinhDanhConThieu } from "@/types/consultation.type";

interface IdentityRequirementBannerProps {
  dinhDanhConThieu: DinhDanhConThieu[];
  choGopHoSo: boolean;
}

/** Cùng nội dung với loi.THIEU_DINH_DANH_BENH_NHAN.* của backend (medical.properties). */
const NOI_DUNG: Record<DinhDanhConThieu, { vi: string; en: string }> = {
  CCCD: {
    vi: "Bệnh nhân từ 14 tuổi: nhập số CCCD của bệnh nhân rồi mới hoàn thành khám",
    en: "The patient is 14 or older: enter the patient's national ID number before completing the visit",
  },
  CCCD_GIAM_HO: {
    vi: "Bệnh nhân dưới 14 tuổi chưa có CCCD: nhập CCCD của bệnh nhân hoặc của người giám hộ",
    en: "The patient is under 14 and has no national ID: enter the patient's or the guardian's national ID number",
  },
  SO_BAO_HIEM_Y_TE: {
    vi: "Bệnh nhân khai có BHYT: nhập số thẻ BHYT rồi mới hoàn thành khám",
    en: "The patient declared health insurance: enter the insurance card number before completing the visit",
  },
};

/** Giấy tờ còn thiếu trước khi hoàn thành khám, và yêu cầu gộp hồ sơ đang chờ quản trị viên duyệt. */
export function IdentityRequirementBanner({
  dinhDanhConThieu,
  choGopHoSo,
}: IdentityRequirementBannerProps) {
  const { lang } = useLanguage();
  if (dinhDanhConThieu.length === 0 && !choGopHoSo) return null;

  return (
    <div className="mb-6 space-y-3">
      {dinhDanhConThieu.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-amber-900">
              {lang === "vi"
                ? "Chưa đủ giấy tờ để hoàn thành khám"
                : "Identity documents needed before completing the visit"}
            </h3>
            <ul className="mt-1 list-disc pl-4 text-xs text-amber-800 space-y-0.5">
              {dinhDanhConThieu.map((thieu) => (
                <li key={thieu}>{NOI_DUNG[thieu][lang === "vi" ? "vi" : "en"]}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {choGopHoSo && (
        <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <p className="text-xs text-blue-800 leading-relaxed">
            {lang === "vi"
              ? "Số CCCD đã nhập thuộc hồ sơ của một tài khoản khác: yêu cầu gộp hồ sơ đang chờ quản trị viên duyệt. Vẫn hoàn thành khám được."
              : "The national ID entered belongs to another account's record: a record merge is waiting for administrator approval. The visit can still be completed."}
          </p>
        </div>
      )}
    </div>
  );
}
