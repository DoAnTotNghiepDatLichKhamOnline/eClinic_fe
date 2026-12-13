import { Bookmark, CheckCircle2, Loader2 } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PrescriptionPrintButton } from "@/shared/components/print/prescription/PrescriptionPrintButton";
import type { PrintVisitData } from "@/shared/components/print/visit/printVisitData";
import { formatDraftTime } from "../examDraft.utils";

interface ExamActionBarProps {
  soThuTu: number | string | null | undefined;
  hoTen: string;
  isEdit: boolean;
  isLocked: boolean;
  canRecord: boolean;
  thieuDinhDanh: boolean;
  isSaving: boolean;
  printData: PrintVisitData | null;
  isPrintDataLoading: boolean;
  draftSavedAt: string | null;
  /** A manual or automatic draft save is in flight. */
  isSavingDraft: boolean;
  onSaveDraft: () => void;
}

/** Fixed bottom bar of the exam page: print Rx, save draft, complete the visit. */
export function ExamActionBar({
  soThuTu,
  hoTen,
  isEdit,
  isLocked,
  canRecord,
  thieuDinhDanh,
  isSaving,
  printData,
  isPrintDataLoading,
  draftSavedAt,
  isSavingDraft,
  onSaveDraft,
}: ExamActionBarProps) {
  const { lang } = useLanguage();
  const canWrite = !isLocked && canRecord;
  const draftTime = draftSavedAt ? formatDraftTime(draftSavedAt, lang) : "";

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-4 sm:px-6 shadow-xl">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 hidden md:inline">
            {lang === "vi"
              ? `Đang khám: #${soThuTu} - ${hoTen}`
              : `Active patient: #${soThuTu} - ${hoTen}`}
          </span>
          {canWrite && draftTime && (
            <span className="text-[11px] text-amber-700 font-medium bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              {lang === "vi" ? `Bản nháp: ${draftTime}` : `Draft: ${draftTime}`}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2.5">
          {/* In đơn thuốc */}
          {isEdit && (
            <PrescriptionPrintButton
              data={isPrintDataLoading ? null : printData}
              className="inline-flex flex-1 justify-center min-h-11 items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-300 transition shadow-xs disabled:opacity-50 disabled:cursor-not-allowed sm:flex-none sm:min-h-0"
              iconClassName="w-4 h-4 text-slate-600"
              label={lang === "vi" ? "In đơn thuốc" : "Print Rx"}
              title={
                lang === "vi"
                  ? "In theo kết quả khám đã lưu; thay đổi chưa lưu sẽ không có trên bản in."
                  : "Prints the saved result; unsaved changes are not included."
              }
            />
          )}

          {/* Lưu tạm */}
          {canWrite && (
            <button
              type="button"
              onClick={onSaveDraft}
              disabled={isSavingDraft}
              className="inline-flex flex-1 justify-center min-h-11 items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-300 transition shadow-xs disabled:opacity-50 disabled:cursor-not-allowed sm:flex-none sm:min-h-0"
            >
              {isSavingDraft ? (
                <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
              ) : (
                <Bookmark className="w-4 h-4 text-amber-600" />
              )}
              {lang === "vi" ? "Lưu tạm" : "Save Draft"}
            </button>
          )}

          {/* Hoàn thành khám */}
          {canWrite && (
            <button
              type="submit"
              form="clinical-exam-form"
              disabled={isSaving || thieuDinhDanh}
              title={
                thieuDinhDanh
                  ? lang === "vi"
                    ? "Nhập đủ giấy tờ tuỳ thân còn thiếu (CCCD / số thẻ BHYT) và lưu hồ sơ bệnh nhân trước"
                    : "Enter and save the missing identity documents (national ID / insurance card) first"
                  : undefined
              }
              className="inline-flex flex-1 basis-full justify-center min-h-11 items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg transition shadow-md sm:flex-none sm:basis-auto sm:min-h-0"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {isSaving
                ? lang === "vi"
                  ? "Đang lưu..."
                  : "Saving..."
                : isEdit
                  ? lang === "vi"
                    ? "Cập nhật bệnh án & Hoàn thành"
                    : "Update & Complete"
                  : lang === "vi"
                    ? "Hoàn thành khám"
                    : "Complete Visit"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
