import { Eye, EyeOff, RotateCcw } from "lucide-react";
import { formatDateTime, formatFullDate } from "@/utils/dateFormatting";
import type { DanhGiaQuanTriResponse } from "@/types/booking.type";
import { CHIP_BASE, CHIP_SLATE, FOLLOW_UP_LABELS } from "../../reviewLabels";
import { StarRating } from "./StarRating";
import styles from "../../../AdminDashboardPage.module.css";

interface ReviewsTableProps {
  rows: DanhGiaQuanTriResponse[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onOpenDetail: (review: DanhGiaQuanTriResponse) => void;
  vi: boolean;
}

const COLUMN_COUNT = 8;

/** Reviews, newest first; the whole row opens the detail, "Chi tiết" is the keyboard path. */
export function ReviewsTable({
  rows,
  isLoading,
  isError,
  onRetry,
  hasActiveFilters,
  onResetFilters,
  onOpenDetail,
  vi,
}: ReviewsTableProps) {
  const lang = vi ? "vi" : "en";

  const renderBody = () => {
    if (isLoading) {
      return Array.from({ length: 5 }, (_, index) => (
        <tr key={`skeleton-${index}`} aria-hidden="true">
          {Array.from({ length: COLUMN_COUNT }, (__, cell) => (
            <td key={cell}>
              <div className="h-3.5 w-full max-w-[140px] animate-pulse rounded bg-slate-200" />
              {(cell === 1 || cell === 2) && (
                <div className="mt-2 h-3 w-2/3 max-w-[90px] animate-pulse rounded bg-slate-100" />
              )}
            </td>
          ))}
        </tr>
      ));
    }

    if (isError) {
      return (
        <tr>
          <td colSpan={COLUMN_COUNT}>
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <span>
                {vi ? "Không tải được danh sách đánh giá." : "Could not load reviews."}
              </span>
              <button type="button" className={styles.actionBtnDanger} onClick={onRetry}>
                <RotateCcw size={13} aria-hidden="true" />
                {vi ? "Thử lại" : "Retry"}
              </button>
            </div>
          </td>
        </tr>
      );
    }

    if (rows.length === 0) {
      return (
        <tr>
          <td colSpan={COLUMN_COUNT} className="py-8 text-center text-sm text-slate-500">
            {hasActiveFilters ? (
              <>
                <p>
                  {vi
                    ? "Không có đánh giá phù hợp bộ lọc."
                    : "No reviews match these filters."}
                </p>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  {vi ? "Đặt lại bộ lọc" : "Reset filters"}
                </button>
              </>
            ) : (
              <p>{vi ? "Chưa có đánh giá nào." : "No reviews yet."}</p>
            )}
          </td>
        </tr>
      );
    }

    return rows.map((review) => (
      <tr
        key={review.id}
        onClick={() => onOpenDetail(review)}
        className="cursor-pointer hover:bg-slate-50"
      >
        <td>
          <StarRating stars={review.soSao} vi={vi} />
        </td>
        <td>
          <span className="block font-semibold text-slate-800">{review.tenBacSi}</span>
          <span className="block text-[11px] text-slate-500">{review.tenChuyenKhoa}</span>
        </td>
        <td>
          <span className="block text-slate-800">{review.tenBenhNhan}</span>
          <span className="block font-mono text-[11px] text-slate-500">{review.maTraCuu}</span>
        </td>
        <td>
          {review.nhanXet ? (
            <span
              className={`line-clamp-2 max-w-md break-words ${review.kiemDuyet.daAn ? "text-slate-400" : ""}`}
              title={review.nhanXet}
            >
              {review.nhanXet}
            </span>
          ) : (
            <span className="italic text-slate-400">
              {vi ? "Không có nhận xét" : "No comment"}
            </span>
          )}
        </td>
        <td className="whitespace-nowrap">{formatFullDate(review.ngayKham, lang)}</td>
        <td className="whitespace-nowrap">
          <span className="block">{formatDateTime(review.ngayTao, lang)}</span>
          {review.ngayCapNhat !== review.ngayTao && (
            <span className="block text-[11px] text-slate-500">
              {vi ? "đã sửa" : "edited"}
            </span>
          )}
        </td>
        <td>
          {review.kiemDuyet.daAn || review.theoDoi ? (
            <span className="flex flex-col items-start gap-1">
              {review.kiemDuyet.daAn && (
                <span className={`${CHIP_BASE} ${CHIP_SLATE} inline-flex items-center gap-1`}>
                  <EyeOff size={12} aria-hidden="true" />
                  {vi ? "Đã ẩn" : "Hidden"}
                </span>
              )}
              {review.theoDoi && (
                <span className={`${CHIP_BASE} ${FOLLOW_UP_LABELS[review.theoDoi.trangThai].chip}`}>
                  {vi
                    ? FOLLOW_UP_LABELS[review.theoDoi.trangThai].vi
                    : FOLLOW_UP_LABELS[review.theoDoi.trangThai].en}
                </span>
              )}
            </span>
          ) : (
            <span className="text-slate-400">—</span>
          )}
        </td>
        <td onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            className={styles.actionBtnOutline}
            onClick={() => onOpenDetail(review)}
          >
            <Eye size={13} aria-hidden="true" />
            {vi ? "Chi tiết" : "Details"}
          </button>
        </td>
      </tr>
    ));
  };

  return (
    <div className={styles.tableScroll}>
      <table className={styles.adminTable}>
        <thead>
          <tr>
            <th>{vi ? "Sao" : "Rating"}</th>
            <th>{vi ? "Bác sĩ" : "Doctor"}</th>
            <th>{vi ? "Bệnh nhân" : "Patient"}</th>
            <th>{vi ? "Nhận xét" : "Comment"}</th>
            <th>{vi ? "Ngày khám" : "Visit date"}</th>
            <th>{vi ? "Ngày đánh giá" : "Reviewed at"}</th>
            <th>{vi ? "Xử lý" : "Status"}</th>
            <th />
          </tr>
        </thead>
        <tbody>{renderBody()}</tbody>
      </table>
    </div>
  );
}
