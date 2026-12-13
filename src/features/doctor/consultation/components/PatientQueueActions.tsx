import type { MouseEvent } from "react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { LichHenTrongNgayItem } from "@/types/consultation.type";
import { isInTodayQueue } from "@/features/doctor/consultation/appointmentStatus";

export type QueueAction = "examine" | "absent" | "requeue";

interface PatientQueueActionsProps {
  patient: LichHenTrongNgayItem;
  /** Thao tác hàng đợi đang chạy (các nút của dòng đó bị khoá). */
  busyAction: { id: number; action: QueueAction } | null;
  onExamine: (p: LichHenTrongNgayItem) => void;
  onMarkAbsent: (p: LichHenTrongNgayItem) => void;
  onRequeue: (p: LichHenTrongNgayItem) => void;
}

const BUTTON_BASE =
  "inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border transition disabled:opacity-50";

/** Ô thao tác của 1 dòng: khám bệnh, và với hàng đợi hôm nay là vắng mặt / đưa lại hàng đợi. */
export function PatientQueueActions({
  patient,
  busyAction,
  onExamine,
  onMarkAbsent,
  onRequeue,
}: PatientQueueActionsProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const busy = busyAction?.id === patient.id ? busyAction.action : null;
  const inTodayQueue = isInTodayQueue(patient);
  const canMarkAbsent =
    inTodayQueue &&
    (patient.trangThaiHangDoi === "CHO_KHAM" ||
      patient.trangThaiHangDoi === "DANG_KHAM");
  const canRequeue = inTodayQueue && patient.trangThaiHangDoi === "VANG_MAT";
  const isFinished =
    patient.trangThai === "DA_KHAM" || patient.trangThai === "DA_HOAN_THANH";
  const saving = vi ? "Đang lưu..." : "Saving...";

  // The row click opens the exam page, so the buttons must not bubble
  const run =
    (action: (p: LichHenTrongNgayItem) => void) =>
    (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      action(patient);
    };

  // Ca khám đã hủy: không khám, không thao tác hàng đợi (bệnh nhân phải đổi lịch)
  if (patient.canDoiLich) {
    return (
      <span className="text-[11px] font-medium text-slate-400">
        {vi ? "Ca đã hủy" : "Session cancelled"}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap justify-center gap-1">
      <button
        type="button"
        disabled={busy !== null}
        onClick={run(onExamine)}
        className={`${BUTTON_BASE} ${
          isFinished
            ? "border-transparent bg-slate-100 hover:bg-slate-200 text-slate-700"
            : "border-transparent bg-teal-600 hover:bg-teal-700 text-white shadow-xs"
        }`}
      >
        {busy === "examine"
          ? vi ? "Đang gọi..." : "Calling..."
          : isFinished
            ? vi ? "Xem bệnh án" : "View Record"
            : vi ? "Khám bệnh" : "Examine"}
      </button>

      {canMarkAbsent && (
        <button
          type="button"
          disabled={busy !== null}
          onClick={run(onMarkAbsent)}
          className={`${BUTTON_BASE} bg-white border-purple-200 text-purple-700 hover:bg-purple-50`}
        >
          {busy === "absent" ? saving : vi ? "Vắng mặt" : "Absent"}
        </button>
      )}

      {canRequeue && (
        <button
          type="button"
          disabled={busy !== null}
          onClick={run(onRequeue)}
          className={`${BUTTON_BASE} bg-white border-amber-200 text-amber-700 hover:bg-amber-50`}
        >
          {busy === "requeue" ? saving : vi ? "Đưa lại hàng đợi" : "Re-queue"}
        </button>
      )}
    </div>
  );
}
