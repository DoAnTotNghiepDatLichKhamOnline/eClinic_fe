import { useRef, useState } from "react";
import type { ApiResponse } from "@/types/common.type";
import type { BacSiQuanTriResponse } from "@/types/catalog.type";
import { getApiErrorMessage } from "@/utils/apiError";
import styles from "../../AdminDashboardPage.module.css";
import type { NotifySuccessFn } from "../hooks/useDoctorPanelFeedback";
import { useDoctorWorkStatus } from "../hooks/useDoctorWorkStatus";

export interface DeactivationTarget {
  doctor: BacSiQuanTriResponse;
  impact: { soCaSapToi: number; soLichHenBiAnhHuong: number };
}

interface DeactivateDoctorModalProps {
  target: DeactivationTarget;
  vi: boolean;
  onClose: () => void;
  notifySuccess: NotifySuccessFn;
}

const REASON_ERROR_ID = "deactivate-reason-error";

/** A service did not answer: the doctor is already inactive and only part of the run is left. */
const isPartialRun = (cause: unknown) =>
  (cause as { response?: { data?: ApiResponse<unknown> } } | null)?.response?.data?.maLoi ===
  "DICH_VU_NOI_BO_LOI";

/**
 * Deactivates a doctor, or finishes a deactivation that stopped halfway ("finishing" mode: the doctor is already
 * inactive, so only the steps still left are listed). Errors stay in the modal, with the reason kept for a retry.
 */
export function DeactivateDoctorModal({
  target,
  vi,
  onClose,
  notifySuccess,
}: DeactivateDoctorModalProps) {
  const workStatus = useDoctorWorkStatus();
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [alert, setAlert] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [partialFailure, setPartialFailure] = useState(false);
  const [impact, setImpact] = useState(target.impact);
  // The mode is fixed when the modal opens: the list refetches while a run is in flight
  const [openedFinishing] = useState(target.doctor.trangThai === "NGUNG_CONG_TAC");

  const { doctor } = target;
  const finishing = openedFinishing || partialFailure;
  const accountLeft = doctor.trangThaiTaiKhoan !== "VO_HIEU_HOA";

  const confirm = async () => {
    if (running) return;
    const lyDo = reason.trim();
    if (!lyDo) {
      setReasonError(vi ? "Vui lòng nhập lý do." : "Please enter a reason.");
      reasonRef.current?.focus();
      return;
    }
    setReasonError("");
    setAlert(null);
    setRunning(true);
    try {
      const result = await workStatus.deactivate(doctor.id, lyDo);
      const done = result.duLieu;
      const base = result.thongDiep || (vi ? "Bác sĩ đã ngừng công tác" : "Doctor deactivated");
      notifySuccess(
        done
          ? vi
            ? `${base} — đã hủy ${done.soCaDaHuy} ca, ${done.soLichHenCanDoi} lịch hẹn cần đổi lịch.`
            : `${base} — ${done.soCaDaHuy} shift(s) cancelled, ${done.soLichHenCanDoi} appointment(s) need rescheduling.`
          : base,
      );
      onClose();
    } catch (cause) {
      setAlert(getApiErrorMessage(cause, vi ? "Ngừng công tác thất bại." : "Deactivation failed."));
      if (isPartialRun(cause)) {
        setPartialFailure(true);
        // The run may have cancelled some shifts already: show what is still left
        try {
          setImpact(await workStatus.loadImpact(doctor.id));
        } catch {
          // Keep the counts from before; the alert already says what is left
        }
      }
    } finally {
      setRunning(false);
    }
  };

  const shiftItems = [
    vi ? `Hủy ${impact.soCaSapToi} ca sắp tới` : `Cancel ${impact.soCaSapToi} upcoming shift(s)`,
    vi
      ? `${impact.soLichHenBiAnhHuong} lịch hẹn đã đặt chuyển sang "cần đổi lịch"; bệnh nhân được thông báo kèm lý do`
      : `${impact.soLichHenBiAnhHuong} booked appointment(s) move to "needs rescheduling"; patients are notified with the reason`,
  ];
  const lockItem = vi
    ? "Khoá tài khoản đăng nhập, đăng xuất mọi phiên; bác sĩ nhận email"
    : "Lock the login and sign out every session; the doctor gets an email";
  const impactItems = finishing
    ? [...(impact.soCaSapToi > 0 ? shiftItems : []), ...(accountLeft ? [lockItem] : [])]
    : [
        ...shiftItems,
        lockItem,
        vi ? "Ẩn khỏi tìm kiếm và đặt lịch công khai" : "Hide from public search and booking",
        vi
          ? "Ca đang diễn ra (nếu có) không bị hủy"
          : "A shift already in progress (if any) is not cancelled",
      ];

  const confirmLabel = running
    ? vi
      ? "Đang xử lý..."
      : "Processing..."
    : partialFailure
      ? vi
        ? "Thử lại"
        : "Retry"
      : finishing
        ? vi
          ? "Hoàn tất ngừng công tác"
          : "Finish deactivation"
        : vi
          ? "Xác nhận ngừng công tác"
          : "Confirm deactivation";

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center bg-black/50 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="deactivate-doctor-title"
        className="w-full max-w-lg rounded-t-xl sm:rounded-xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl max-h-[100dvh] overflow-y-auto overscroll-contain sm:max-h-[90vh]"
      >
        <h3 id="deactivate-doctor-title" className="text-lg font-bold text-rose-700 mb-2">
          {finishing
            ? vi
              ? "Hoàn tất ngừng công tác"
              : "Finish deactivation"
            : vi
              ? "Ngừng công tác bác sĩ"
              : "Deactivate Doctor"}
        </h3>
        <p className="text-sm font-semibold text-slate-800 mb-3">
          {doctor.hoTen} ({doctor.maBacSi}) - {doctor.tenChuyenKhoa}
        </p>

        <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
          <p className="font-bold mb-1">
            {finishing
              ? vi
                ? "Việc còn lại:"
                : "Still to do:"
              : vi
                ? "Cảnh báo ảnh hưởng:"
                : "Impact Warning:"}
          </p>
          {impactItems.length > 0 ? (
            <ul className="list-disc pl-5 space-y-1">
              {impactItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p>
              {vi
                ? "Không còn việc nào. Chạy lại để kiểm tra."
                : "Nothing left. Run again to re-check."}
            </p>
          )}
        </div>

        <label className="block text-xs font-semibold mb-3">
          {vi ? "Lý do ngừng công tác (bắt buộc) *" : "Reason for deactivation (required) *"}
          <textarea
            ref={reasonRef}
            rows={3}
            aria-required="true"
            aria-invalid={reasonError ? true : undefined}
            aria-describedby={reasonError ? REASON_ERROR_ID : undefined}
            className="w-full mt-1 p-2 border rounded text-xs"
            placeholder={
              vi ? "Nhập lý do (nghỉ việc, chuyển viện, nghỉ phép dài hạn...)" : "Enter reason..."
            }
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (reasonError && e.target.value.trim()) setReasonError("");
            }}
          />
          {reasonError && (
            <span id={REASON_ERROR_ID} className="mt-1 block font-normal text-rose-700">
              {reasonError}
            </span>
          )}
          <span className="mt-1 block text-[11px] font-normal text-slate-500">
            {vi
              ? "Lý do được gửi cho bác sĩ và các bệnh nhân có lịch hẹn bị ảnh hưởng."
              : "The reason is sent to the doctor and to the patients whose appointments are affected."}
          </span>
        </label>

        {alert && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
          >
            {alert}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0">
          <button
            type="button"
            className={styles.secondaryButton}
            disabled={running}
            onClick={onClose}
          >
            {vi ? "Hủy bỏ" : "Cancel"}
          </button>
          <button
            type="button"
            className={styles.actionBtnDanger}
            disabled={running}
            aria-busy={running || undefined}
            onClick={() => void confirm()}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
