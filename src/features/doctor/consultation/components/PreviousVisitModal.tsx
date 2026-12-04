import { useState } from "react";
import { Modal } from "antd";
import { Clock, FileX, History, Stethoscope } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import {
  formatDateTimeCompact,
  formatFullDateWithWeekday,
} from "@/utils/dateFormatting";
import type { LanKhamTruocItem } from "@/types/consultation.type";
import { ExamResultRecord } from "@/shared/components/medical/ExamResultRecord";
import {
  TRANG_THAI_LABELS,
  noResultReason,
} from "@/features/doctor/consultation/appointmentStatus";

interface PreviousVisitModalProps {
  visit: LanKhamTruocItem | null;
  open: boolean;
  onClose: () => void;
  onOpenHistory: (idLichHen: number) => void;
}

const FOCUS_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500";
const FALLBACK_STATUS_COLOR = "bg-slate-100 text-slate-600 border-slate-200";

/**
 * Chi tiết một lần khám trước, theo kiểu "Xem kết quả" của Lịch hẹn của tôi.
 * "Xem lịch sử sửa" đóng modal này trước, rồi mới mở lịch sử ở `afterClose`, để hai modal không chồng nhau.
 */
export function PreviousVisitModal({
  visit,
  open,
  onClose,
  onOpenHistory,
}: PreviousVisitModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [pendingHistoryId, setPendingHistoryId] = useState<number | null>(null);

  const ketQua = visit?.ketQua ?? null;
  const status = visit
    ? TRANG_THAI_LABELS[visit.trangThai] ?? {
        vi: visit.trangThai,
        en: visit.trangThai,
        color: FALLBACK_STATUS_COLOR,
      }
    : null;

  return (
    <Modal
      open={open && visit != null}
      onCancel={onClose}
      afterClose={() => {
        if (pendingHistoryId != null) {
          onOpenHistory(pendingHistoryId);
          setPendingHistoryId(null);
        }
      }}
      footer={null}
      width={672}
      centered
      destroyOnHidden
      classNames={{ body: "max-h-[70vh] overflow-y-auto" }}
      title={
        visit && (
          <div>
            <p className="text-xs font-bold uppercase text-emerald-800">
              {vi ? "Lượt khám trước" : "Earlier visit"}
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">
              {vi ? "Chi tiết lượt khám" : "Visit details"}
            </h2>
            <p className="mt-1 text-xs font-mono font-semibold text-slate-500">
              #{visit.maTraCuu}
            </p>
          </div>
        )
      }
    >
      {visit && status && (
        <div className="space-y-5">
          {/* Thông tin lượt khám & bác sĩ */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/60 flex-wrap gap-2">
              <span className="text-xs text-slate-500 font-medium">
                {formatFullDateWithWeekday(visit.gioKhamDuKien, lang)}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${status.color}`}
              >
                {vi ? status.vi : status.en}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-start gap-2.5 p-2.5 bg-white rounded-xl border border-slate-100">
                <Stethoscope size={16} className="text-emerald-700 mt-0.5 shrink-0" aria-hidden />
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-400 block font-medium uppercase">
                    {vi ? "Bác sĩ phụ trách" : "Doctor"}
                  </span>
                  <strong className="text-slate-800 text-sm break-words">
                    {visit.bacSi.hoTen || "—"}
                  </strong>
                  <span className="text-[11px] text-emerald-800 block font-semibold mt-0.5">
                    {visit.tenChuyenKhoa || "—"}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 bg-white rounded-xl border border-slate-100">
                <Clock size={16} className="text-emerald-700 mt-0.5 shrink-0" aria-hidden />
                <div>
                  <span className="text-[11px] text-slate-400 block font-medium uppercase">
                    {vi ? "Giờ khám" : "Visit time"}
                  </span>
                  <strong className="text-slate-800 text-sm tabular-nums">
                    {formatDateTimeCompact(visit.gioKhamDuKien)}
                  </strong>
                </div>
              </div>

              {visit.lyDoKham && (
                <div className="p-2.5 bg-white rounded-xl border border-slate-100 sm:col-span-2">
                  <span className="text-[11px] text-slate-400 block font-medium uppercase">
                    {vi ? "Lý do khám" : "Reason"}
                  </span>
                  <span className="text-slate-700 break-words">{visit.lyDoKham}</span>
                </div>
              )}
            </div>
          </div>

          {/* Kết quả khám, hoặc lý do chưa có */}
          {ketQua ? (
            <ExamResultRecord ketQua={ketQua} />
          ) : (
            <div
              role="status"
              className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-5 text-center"
            >
              <FileX className="mx-auto h-8 w-8 text-slate-300" aria-hidden />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                {vi ? "Chưa ghi nhận kết quả khám" : "No result recorded"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {noResultReason(visit.trangThai, vi)}
              </p>
            </div>
          )}

          {/* Lịch sử sửa bệnh án */}
          {ketQua?.ngaySuaCuoi && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
              <span className="text-xs text-slate-500">
                {vi ? "Sửa lần cuối" : "Last edited"}{" "}
                {formatDateTimeCompact(ketQua.ngaySuaCuoi)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setPendingHistoryId(visit.idLichHen);
                  onClose();
                }}
                className={`inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded border border-amber-200 transition ${FOCUS_CLASS}`}
              >
                <History className="w-3 h-3" aria-hidden />
                {vi ? "Xem lịch sử sửa" : "View edit history"}
              </button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
