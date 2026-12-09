import { Clock } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PAST_APPROVAL } from "@/utils/shiftRequestPastApproval";

interface PastApprovalTagProps {
  className?: string;
}

/** Orange "Quá hạn duyệt" tag for a waiting shift request whose shift has already started. */
export function PastApprovalTag({ className = "" }: PastApprovalTagProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border bg-orange-50 text-orange-700 border-orange-200 whitespace-nowrap ${className}`}
      title={vi ? PAST_APPROVAL.hintVi : PAST_APPROVAL.hintEn}
    >
      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
      {vi ? PAST_APPROVAL.vi : PAST_APPROVAL.en}
    </span>
  );
}
