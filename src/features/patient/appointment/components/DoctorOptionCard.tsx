import { Info, Star } from "lucide-react";
import type { Lang } from "@/types/i18n";
import type { BacSiResponse } from "@/types/catalog.type";
import { AvatarImage } from "@/shared/components/ui/AvatarImage";

/** Học vị + họ tên, như trên thẻ và tiêu đề hồ sơ. */
export const getDoctorDisplayName = (doctor: BacSiResponse) =>
  `${doctor.hocVi ? `${doctor.hocVi} ` : ""}${doctor.hoTen}`;

interface DoctorAvatarProps {
  doctor: BacSiResponse;
  className: string;
}

/** Ảnh đại diện tròn của bác sĩ; chữ cái đầu của tên khi chưa có ảnh. */
export function DoctorAvatar({ doctor, className }: DoctorAvatarProps) {
  return (
    <div className={`rounded-full overflow-hidden bg-slate-200 shrink-0 border border-slate-200 ${className}`}>
      <AvatarImage
        src={doctor.anhDaiDien}
        alt={doctor.hoTen}
        className="w-full h-full object-cover"
        fallbackInitials={doctor.hoTen.split(" ").slice(-1)[0]?.[0] || "BS"}
        initialsClassName="w-full h-full flex items-center justify-center bg-emerald-100 text-emerald-800 font-bold text-sm"
      />
    </div>
  );
}

interface DoctorRatingProps {
  doctor: BacSiResponse;
  lang: Lang;
  /** `card`: một dòng nhỏ trên thẻ chọn bác sĩ. `badge`: nhãn hổ phách như trang hồ sơ. */
  variant: "card" | "badge";
}

/** Điểm đánh giá trung bình và số lượt đánh giá, hoặc "chưa có đánh giá". */
export function DoctorRating({ doctor, lang, variant }: DoctorRatingProps) {
  const vi = lang === "vi";

  if (typeof doctor.diemDanhGia !== "number") {
    return (
      <p className={`${variant === "card" ? "text-[11px]" : "text-xs"} text-slate-400`}>
        {vi ? "Chưa có đánh giá" : "No reviews yet"}
      </p>
    );
  }

  const score = doctor.diemDanhGia.toFixed(1);
  const count = vi
    ? `(${doctor.soDanhGia} đánh giá)`
    : `(${doctor.soDanhGia} ${doctor.soDanhGia === 1 ? "review" : "reviews"})`;
  if (variant === "badge") {
    // "X.X / 5.0" đã nói thang điểm, không cần thêm chữ ẩn cho trình đọc màn hình.
    return (
      <p className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-bold text-amber-700">
          <Star size={13} fill="currentColor" aria-hidden="true" />
          {score} / 5.0
        </span>
        <span className="text-slate-500">{count}</span>
      </p>
    );
  }

  return (
    <p className="flex min-w-0 items-center gap-1 text-[11px] text-slate-500">
      <Star size={12} fill="currentColor" className="shrink-0 text-amber-500" aria-hidden="true" />
      <span className="font-bold text-amber-700">{score}</span>
      <span className="sr-only">{vi ? " trên 5" : " out of 5"}</span>
      <span className="truncate">{count}</span>
    </p>
  );
}

interface DoctorOptionCardProps {
  doctor: BacSiResponse;
  lang: Lang;
  isSelected: boolean;
  onSelect: () => void;
  onShowDetails: () => void;
}

const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-navy";

/**
 * Thẻ chọn bác sĩ ở bước đặt lịch. Nút chọn và nút "Chi tiết" là hai nút anh em,
 * nên bấm "Chi tiết" không bao giờ chọn thẻ.
 */
export function DoctorOptionCard({
  doctor,
  lang,
  isSelected,
  onSelect,
  onShowDetails,
}: DoctorOptionCardProps) {
  const vi = lang === "vi";
  const displayName = getDoctorDisplayName(doctor);

  return (
    <div
      className={`flex flex-col rounded-xl border transition-all ${
        isSelected
          ? "border-navy bg-emerald-50/50 ring-2 ring-navy/20 shadow-sm"
          : "border-slate-200 bg-white hover:border-slate-300"
      }`}
    >
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={onSelect}
        className={`flex flex-1 items-start gap-3 p-3.5 text-left rounded-t-xl ${FOCUS_RING} ${
          isSelected ? "" : "hover:bg-slate-50/50"
        }`}
      >
        <DoctorAvatar doctor={doctor} className="w-10 h-10" />
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900 truncate">{displayName}</p>
          <p className="text-xs text-emerald-700 font-semibold truncate mt-0.5">
            {doctor.chucVu || doctor.tenChuyenKhoa}
          </p>
          {doctor.soNamKinhNghiem ? (
            <p className="text-[11px] text-slate-400 mt-1">
              {doctor.soNamKinhNghiem} {vi ? "năm kinh nghiệm" : "years exp"}
            </p>
          ) : null}
          <div className="mt-1">
            <DoctorRating doctor={doctor} lang={lang} variant="card" />
          </div>
        </div>
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={vi ? `Chi tiết về ${displayName}` : `Details for ${displayName}`}
        onClick={onShowDetails}
        className={`flex min-h-11 sm:min-h-9 items-center justify-center gap-1.5 border-t border-slate-200/80 px-3 text-xs font-semibold text-navy rounded-b-xl hover:bg-slate-100/70 ${FOCUS_RING}`}
      >
        <Info size={14} aria-hidden="true" />
        {vi ? "Chi tiết" : "Details"}
      </button>
    </div>
  );
}
