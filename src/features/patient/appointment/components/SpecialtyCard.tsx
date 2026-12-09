import type { Ref } from "react";
import type { Lang } from "@/types/i18n";
import type { ChuyenKhoaResponse } from "@/types/catalog.type";
import { getSpecialtyIcon, isSpecialtyPediatric } from "../appointment.utils";

interface SpecialtyThumbProps {
  spec: ChuyenKhoaResponse;
  isSelected: boolean;
}

/** Ảnh minh họa hoặc icon của chuyên khoa: 40px trên điện thoại, 48px từ sm trở lên. */
export function SpecialtyThumb({ spec, isSelected }: SpecialtyThumbProps) {
  const Icon = getSpecialtyIcon(spec.tenChuyenKhoa);
  if (spec.anhMinhHoa) {
    return (
      <img
        src={spec.anhMinhHoa}
        alt={spec.tenChuyenKhoa}
        className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl object-cover shrink-0 border border-slate-100"
        loading="lazy"
      />
    );
  }
  return (
    <div
      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
        isSelected ? "bg-navy text-white" : "bg-slate-100 text-slate-700"
      }`}
    >
      <Icon size={22} />
    </div>
  );
}

interface SpecialtyCardProps {
  spec: ChuyenKhoaResponse;
  lang: Lang;
  isSelected: boolean;
  onSelect: () => void;
  cardRef?: Ref<HTMLButtonElement>;
}

/** Thẻ chọn chuyên khoa. Trên điện thoại chỉ hiện tên để danh sách dài không phải cuộn quá nhiều. */
export function SpecialtyCard({ spec, lang, isSelected, onSelect, cardRef }: SpecialtyCardProps) {
  const isChildSpec = isSpecialtyPediatric(spec.tenChuyenKhoa);

  return (
    <button
      ref={cardRef}
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      className={`relative flex items-center gap-3 p-2.5 sm:p-3 text-left rounded-xl border transition-all cursor-pointer scroll-mt-24 scroll-mb-4 ${
        isSelected
          ? "border-navy! bg-[#ECFDF5]! ring-2 ring-navy/20 shadow-sm"
          : "border-slate-200/90! bg-white! hover:border-emerald-300! hover:bg-slate-50/60!"
      }`}
    >
      {isChildSpec && (
        <span className="absolute top-2 right-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
          {lang === "vi" ? "Trẻ em" : "Kids"}
        </span>
      )}
      <SpecialtyThumb spec={spec} isSelected={isSelected} />
      <div className="min-w-0 flex-1 pr-6">
        <span className="block text-sm font-bold text-slate-800 leading-tight">
          {spec.tenChuyenKhoa}
        </span>
        {spec.moTa ? (
          <span className="hidden sm:block text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
            {spec.moTa}
          </span>
        ) : (
          <span className="hidden sm:block text-xs text-slate-400 mt-1 italic">
            {lang === "vi" ? "Thăm khám & điều trị chuyên sâu" : "Specialized consultation"}
          </span>
        )}
      </div>
    </button>
  );
}
