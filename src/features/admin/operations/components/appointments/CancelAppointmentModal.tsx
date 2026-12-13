import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminBookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { Modal } from "@/shared/components/ui/Modal";
import { DiscardChangesDialog } from "@/shared/components/ui/DiscardChangesDialog";
import { useDiscardGuard } from "@/hooks/useDiscardGuard";
import { getApiErrorMessage } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";
import { formatFullDate } from "@/utils/dateFormatting";
import type { LichHenQuanTriResponse } from "@/types/booking.type";
import { timeOf } from "../../appointmentLabels";
import styles from "../../../AdminDashboardPage.module.css";

interface CancelAppointmentModalProps {
  row: LichHenQuanTriResponse;
  onClose: () => void;
  onDone: () => void;
}

const REASON_MAX = 500;
const FORM_ID = "admin-cancel-appointment-form";

export function CancelAppointmentModal({
  row,
  onClose,
  onDone,
}: CancelAppointmentModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const client = useQueryClient();
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const mutation = useMutation({
    mutationFn: (lyDo: string) =>
      adminBookingService.huyLichHenThayQuanTri(row.id, { lyDo }),
    onSuccess: () => {
      notifyAuth(
        "success",
        vi ? "Đã hủy lịch hẹn" : "Appointment cancelled",
        vi
          ? `Lịch hẹn ${row.maTraCuu} đã được hủy.`
          : `Appointment ${row.maTraCuu} was cancelled.`,
      );
      void client.invalidateQueries({ queryKey: ["booking", "admin-appointments"] });
      void client.invalidateQueries({
        queryKey: ["booking", "admin-patient-appointments"],
      });
      onDone();
    },
    onError: (cause) =>
      setSubmitError(
        getApiErrorMessage(
          cause,
          vi ? "Không hủy được lịch hẹn." : "Could not cancel the appointment.",
        ),
      ),
  });

  // Backdrop / Escape: confirm first once a reason is typed; never while the request is in flight.
  const guard = useDiscardGuard(reason.trim().length > 0, onClose);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setReasonError(vi ? "Nhập lý do hủy." : "Enter a reason.");
      document.getElementById(`${FORM_ID}-reason`)?.focus();
      return;
    }
    setReasonError("");
    setSubmitError("");
    mutation.mutate(trimmed);
  };

  return (
    <>
      <Modal
        isOpen
        onClose={onClose}
        onDismiss={guard.requestClose}
        closeOnBackdropClick
        busy={mutation.isPending}
        maxWidth="md"
        title={`${vi ? "Hủy lịch hẹn" : "Cancel appointment"} ${row.maTraCuu}`}
        footer={
          <>
            <button
              type="button"
              className={styles.actionBtnOutline}
              onClick={onClose}
              disabled={mutation.isPending}
            >
              {vi ? "Đóng" : "Close"}
            </button>
            <button
              type="submit"
              form={FORM_ID}
              className={styles.actionBtnDanger}
              disabled={mutation.isPending}
            >
              {mutation.isPending
                ? vi
                  ? "Đang hủy..."
                  : "Cancelling..."
                : vi
                  ? "Hủy lịch hẹn"
                  : "Cancel appointment"}
            </button>
          </>
        }
      >
        <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-4">
          <p className="text-sm text-slate-700">
            <span className="font-semibold">{row.benhNhan.hoTen}</span> ·{" "}
            {formatFullDate(row.gioKhamDuKien, lang)}{" "}
            {timeOf(row.gioBatDauKhung)}–{timeOf(row.gioKetThucKhung)}
            {row.bacSi ? ` · ${row.bacSi.hoTen}` : ""}
          </p>
          <p className="text-sm text-slate-600">
            {vi
              ? "Bệnh nhân sẽ nhận thông báo và email."
              : "The patient is notified by email."}
          </p>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            <span>{vi ? "Lý do hủy" : "Reason"}</span>
            <textarea
              id={`${FORM_ID}-reason`}
              rows={3}
              maxLength={REASON_MAX}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-invalid={Boolean(reasonError)}
              aria-describedby={`${FORM_ID}-reason-hint`}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-teal-600 focus:outline-none"
            />
            <span
              id={`${FORM_ID}-reason-hint`}
              className="flex justify-between gap-2 text-xs font-normal"
            >
              <span className="text-rose-700">{reasonError}</span>
              <span className="text-slate-500 tabular-nums">
                {reason.length}/{REASON_MAX}
              </span>
            </span>
          </label>
          {submitError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
            >
              {submitError}
            </p>
          )}
        </form>
      </Modal>
      <DiscardChangesDialog {...guard.dialog} />
    </>
  );
}
