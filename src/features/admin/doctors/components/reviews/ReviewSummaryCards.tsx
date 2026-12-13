import { MessageSquareText, Star, ThumbsDown } from "lucide-react";
import type { TongQuanDanhGiaQuanTriResponse } from "@/types/booking.type";
import type { ReviewStarFilter } from "../../hooks/useReviewFilters";
import styles from "../../../AdminDashboardPage.module.css";

interface ReviewSummaryCardsProps {
  summary: TongQuanDanhGiaQuanTriResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** The active star filter; the matching card or bar is highlighted. */
  stars: ReviewStarFilter | undefined;
  /** Toggles the star filter: pressing the active one clears it. */
  onToggleStars: (stars: ReviewStarFilter) => void;
  vi: boolean;
}

const LEVELS = [5, 4, 3, 2, 1] as const;
const activeRing = "ring-1 ring-teal-600";

function ValueSkeleton() {
  return <span className="block h-6 w-16 animate-pulse rounded bg-slate-200" aria-hidden="true" />;
}

/**
 * Average, total, low-star count and the 5-bar distribution for the current filters. The stars
 * filter is ignored here, so every bar stays meaningful and doubles as that filter.
 */
export function ReviewSummaryCards({
  summary,
  isLoading,
  isError,
  onRetry,
  stars,
  onToggleStars,
  vi,
}: ReviewSummaryCardsProps) {
  const locale = vi ? "vi-VN" : "en-US";
  const total = summary?.soDanhGia ?? 0;
  const showSkeleton = isLoading || (!summary && !isError);
  const value = (content: string) => (showSkeleton ? <ValueSkeleton /> : isError ? "—" : content);

  return (
    <div className="mb-4">
      <div className={styles.statsGrid} style={{ marginBottom: 8 }}>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: "#fef3c7", color: "#b45309" }}>
            <Star aria-hidden="true" />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>
              {value(
                summary?.diemTrungBinh == null
                  ? "—"
                  : `${summary.diemTrungBinh.toLocaleString(locale, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })} ★`,
              )}
            </span>
            <span className={styles.statLabel}>{vi ? "Điểm trung bình" : "Average rating"}</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <MessageSquareText aria-hidden="true" />
          </div>
          <div className={styles.statInfo}>
            <span className={`${styles.statValue} tabular-nums`}>
              {value(total.toLocaleString(locale))}
            </span>
            <span className={styles.statLabel}>{vi ? "Tổng đánh giá" : "Total reviews"}</span>
            {!showSkeleton && !isError && (summary?.soDaAn ?? 0) > 0 && (
              <span style={{ display: "block", marginTop: 2, fontSize: 11, color: "#64748b" }}>
                {vi
                  ? `${summary?.soDaAn.toLocaleString(locale)} đã ẩn`
                  : `${summary?.soDaAn.toLocaleString(locale)} hidden`}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          aria-pressed={stars === "low"}
          onClick={() => onToggleStars("low")}
          className={`${styles.statCard} ${styles.statCardButton} ${
            stars === "low" ? styles.statCardActive : ""
          }`}
        >
          <div className={styles.statIcon} style={{ background: "#ffe4e6", color: "#be123c" }}>
            <ThumbsDown aria-hidden="true" />
          </div>
          <div className={styles.statInfo}>
            <span className={`${styles.statValue} tabular-nums`}>
              {value((summary?.soDanhGiaThap ?? 0).toLocaleString(locale))}
            </span>
            <span className={styles.statLabel}>
              {vi ? "Đánh giá thấp (1–2★)" : "Low reviews (1–2★)"}
            </span>
            {!showSkeleton && !isError && (summary?.soChuaXuLy ?? 0) > 0 && (
              <span
                style={{ display: "block", marginTop: 2, fontSize: 11, fontWeight: 600, color: "#be123c" }}
              >
                {vi
                  ? `${summary?.soChuaXuLy.toLocaleString(locale)} chưa xử lý`
                  : `${summary?.soChuaXuLy.toLocaleString(locale)} not handled`}
              </span>
            )}
          </div>
        </button>

        <div className={styles.statCard} style={{ display: "block", paddingTop: 12, paddingBottom: 12 }}>
          <span className={styles.statLabel} style={{ display: "block", marginTop: 0, marginBottom: 6 }}>
            {vi ? "Phân bố theo sao" : "Rating distribution"}
          </span>
          <div className="flex flex-col gap-0.5">
            {LEVELS.map((level) => {
              const count = summary?.phanBo[String(level)] ?? 0;
              const key = String(level) as ReviewStarFilter;
              const pressed = stars === key;
              return (
                <button
                  key={level}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => onToggleStars(key)}
                  aria-label={
                    vi ? `${level} sao: ${count} đánh giá` : `${level} stars: ${count} reviews`
                  }
                  className={`flex items-center gap-2 rounded px-1 py-0.5 text-xs cursor-pointer hover:bg-slate-50 ${
                    pressed ? activeRing : ""
                  }`}
                >
                  <span className="w-7 shrink-0 text-left font-semibold text-slate-600">
                    {level}★
                  </span>
                  <span className="h-2 flex-1 overflow-hidden rounded bg-slate-100">
                    <span
                      className={`block h-full rounded ${level <= 2 ? "bg-rose-400" : "bg-amber-400"}`}
                      style={{ width: `${total ? (count / total) * 100 : 0}%` }}
                    />
                  </span>
                  <span className="w-8 shrink-0 text-right tabular-nums text-slate-600">
                    {showSkeleton ? "…" : count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {isError ? (
        <p role="alert" className="flex items-center gap-2 text-xs text-rose-700">
          {vi ? "Không tải được số liệu tổng quan." : "Could not load the summary."}
          <button
            type="button"
            onClick={onRetry}
            className="font-semibold text-teal-700 underline hover:text-teal-900 cursor-pointer"
          >
            {vi ? "Thử lại" : "Retry"}
          </button>
        </p>
      ) : (
        <p className="text-[11px] text-slate-500">
          {vi
            ? "Số liệu theo bộ lọc hiện tại (kể cả hiển thị và theo dõi), tính mọi mức sao."
            : "Figures follow the current filters (visibility and follow-up included) and count every star level."}
        </p>
      )}
    </div>
  );
}
