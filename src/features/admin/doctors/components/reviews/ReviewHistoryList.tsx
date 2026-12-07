import { RotateCcw } from "lucide-react";
import { formatDateTime } from "@/utils/dateFormatting";
import { SectionHeading } from "../../../components/DetailFields";
import { useReviewHistory } from "../../hooks/useReviewModeration";
import { ACTION_LABELS, followUpLabel } from "../../reviewLabels";

interface ReviewHistoryListProps {
  reviewId: number;
  vi: boolean;
}

/** "Lịch sử xử lý": every hide, unhide and follow-up save on the review, newest first. */
export function ReviewHistoryList({ reviewId, vi }: ReviewHistoryListProps) {
  const lang = vi ? "vi" : "en";
  const history = useReviewHistory(reviewId);
  const entries = history.data?.duLieu ?? [];

  const renderBody = () => {
    if (history.isLoading) {
      return (
        <div className="space-y-2" aria-hidden="true">
          {[0, 1].map((index) => (
            <div key={index}>
              <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-200" />
              <div className="mt-1.5 h-3 w-1/2 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      );
    }

    if (history.isError) {
      return (
        <p role="alert" className="flex items-center gap-2 text-xs text-rose-700">
          {vi ? "Không tải được lịch sử xử lý." : "Could not load the history."}
          <button
            type="button"
            onClick={() => void history.refetch()}
            className="inline-flex items-center gap-1 font-semibold text-teal-700 underline hover:text-teal-900 cursor-pointer"
          >
            <RotateCcw size={12} aria-hidden="true" />
            {vi ? "Thử lại" : "Retry"}
          </button>
        </p>
      );
    }

    if (entries.length === 0) {
      return (
        <p className="text-sm text-slate-500">
          {vi ? "Chưa có thao tác nào." : "No actions yet."}
        </p>
      );
    }

    return (
      <ol className="space-y-2.5 border-l border-slate-200 pl-3">
        {entries.map((entry) => (
          <li key={entry.id} className="text-sm">
            <p className="text-slate-800">
              <span className="font-semibold">
                {vi ? ACTION_LABELS[entry.hanhDong].vi : ACTION_LABELS[entry.hanhDong].en}
              </span>
              <span className="text-slate-500">
                {" · "}
                {entry.quanTri.hoTen} · {formatDateTime(entry.ngayTao, lang)}
              </span>
            </p>
            {entry.hanhDong === "THEO_DOI" && (
              <p className="text-xs text-slate-600">
                {followUpLabel(entry.giaTriTruoc, vi)} → {followUpLabel(entry.giaTriSau, vi)}
              </p>
            )}
            {entry.lyDo && (
              <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-slate-600">
                {entry.lyDo}
              </p>
            )}
          </li>
        ))}
      </ol>
    );
  };

  return (
    <section>
      <SectionHeading>{vi ? "Lịch sử xử lý" : "Action history"}</SectionHeading>
      {renderBody()}
    </section>
  );
}
