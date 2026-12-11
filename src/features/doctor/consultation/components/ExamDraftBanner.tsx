import { Popconfirm } from "antd";
import { TriangleAlert, History, RotateCcw, Trash2 } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatDraftTime } from "../examDraft.utils";
import type { ExamDraftStatus } from "../hooks/useExamDraft";

interface ExamDraftBannerProps {
  status: ExamDraftStatus;
  savedAt: string | null;
  onRestore: () => void;
  onDiscard: () => void;
}

/** Inline notice above the exam form when a saved draft was restored or is stale. */
export function ExamDraftBanner({ status, savedAt, onRestore, onDiscard }: ExamDraftBannerProps) {
  const { lang } = useLanguage();
  if (status === "none" || !savedAt) return null;

  const time = formatDraftTime(savedAt, lang);
  const isStale = status === "stale";
  const buttonClass =
    "inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500";

  return (
    <div
      role="status"
      className="mb-5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
    >
      <div className="flex items-center gap-2">
        {isStale ? (
          <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0" />
        ) : (
          <History className="w-4 h-4 text-amber-600 shrink-0" />
        )}
        <span>
          {isStale
            ? lang === "vi"
              ? `Kết quả khám đã được lưu lại sau bản nháp lúc ${time}. Bản nháp chưa được áp dụng.`
              : `The saved result changed after the draft from ${time}. The draft was not applied.`
            : lang === "vi"
              ? `Đã khôi phục bản nháp lúc ${time}`
              : `Restored draft from ${time}`}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isStale && (
          <button
            type="button"
            onClick={onRestore}
            className={`${buttonClass} bg-amber-600 hover:bg-amber-700 text-white`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {lang === "vi" ? "Khôi phục bản nháp" : "Restore draft"}
          </button>
        )}
        <Popconfirm
          title={
            lang === "vi"
              ? "Bỏ bản nháp và quay về dữ liệu đã lưu?"
              : "Discard the draft and go back to the saved data?"
          }
          okText={lang === "vi" ? "Bỏ bản nháp" : "Discard draft"}
          cancelText={lang === "vi" ? "Giữ lại" : "Keep"}
          okButtonProps={{ danger: true }}
          onConfirm={onDiscard}
        >
          <button
            type="button"
            className={`${buttonClass} text-amber-800 hover:bg-amber-100`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            {lang === "vi" ? "Bỏ bản nháp" : "Discard draft"}
          </button>
        </Popconfirm>
      </div>
    </div>
  );
}
