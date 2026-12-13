import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { adminBookingService } from "@/services/booking";
import { useCaKhamTheoNgay } from "@/hooks/useBooking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { Modal } from "@/shared/components/ui/Modal";
import { DateField } from "@/shared/components/ui/DateField";
import { DiscardChangesDialog } from "@/shared/components/ui/DiscardChangesDialog";
import { useDiscardGuard } from "@/hooks/useDiscardGuard";
import { getApiErrorMessage } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";
import { formatFullDate, toDateKey } from "@/utils/dateFormatting";
import type { LichHenQuanTriResponse } from "@/types/booking.type";
import { timeOf } from "../../appointmentLabels";
import { TimeSlotButtons } from "./TimeSlotButtons";
import styles from "../../../AdminDashboardPage.module.css";

interface AdminRescheduleModalProps {
  row: LichHenQuanTriResponse;
  onClose: () => void;
  onDone: () => void;
}

interface SelectedSlot {
  idLichLamViec: number;
  gioBatDau: string;
}

const REASON_MAX = 500;
const FORM_ID = "admin-reschedule-form";

export function AdminRescheduleModal({
  row,
  onClose,
  onDone,
}: AdminRescheduleModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const client = useQueryClient();
  const today = toDateKey(new Date());
  const appointmentDay = row.gioKhamDuKien.slice(0, 10);
  const [day, setDay] = useState(appointmentDay >= today ? appointmentDay : today);
  const [slot, setSlot] = useState<SelectedSlot | null>(null);
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const doctorId = row.bacSi?.id;
  const slotsQuery = useCaKhamTheoNgay(
    doctorId && day ? { ngay: day, idBacSi: doctorId } : undefined,
  );

  const mutation = useMutation({
    mutationFn: (payload: SelectedSlot & { lyDo: string }) =>
      adminBookingService.doiLichHenThayQuanTri(row.id, {
        idLichLamViec: payload.idLichLamViec,
        gioBatDauKhung: payload.gioBatDau,
        lyDo: payload.lyDo,
      }),
    onSuccess: (response) => {
      const newCode = response.duLieu?.lichHen.maTraCuu;
      notifyAuth(
        "success",
        vi ? "Đã đổi lịch" : "Appointment rescheduled",
        newCode
          ? vi
            ? `Đã đổi lịch sang ${newCode}.`
            : `Rescheduled to ${newCode}.`
          : vi
            ? `Đã đổi lịch hẹn ${row.maTraCuu}.`
            : `Appointment ${row.maTraCuu} was rescheduled.`,
      );
      void client.invalidateQueries({ queryKey: ["booking", "admin-appointments"] });
      void client.invalidateQueries({
        queryKey: ["booking", "admin-patient-appointments"],
      });
      void client.invalidateQueries({ queryKey: ["booking", "ca-kham"] });
      onDone();
    },
    onError: (cause) =>
      setSubmitError(
        getApiErrorMessage(
          cause,
          vi ? "Không đổi được lịch hẹn." : "Could not reschedule the appointment.",
        ),
      ),
  });

  // Backdrop / Escape: confirm first once a slot is picked or a reason typed; never mid-request.
  const guard = useDiscardGuard(Boolean(slot) || reason.trim().length > 0, onClose);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!slot) {
      setFieldError(vi ? "Chọn một khung giờ mới." : "Choose a new time slot.");
      return;
    }
    if (!trimmed) {
      setFieldError(vi ? "Nhập lý do đổi lịch." : "Enter a reason.");
      document.getElementById(`${FORM_ID}-reason`)?.focus();
      return;
    }
    setFieldError("");
    setSubmitError("");
    mutation.mutate({ ...slot, lyDo: trimmed });
  };

  const renderSlots = () => {
    if (!doctorId) {
      return (
        <p className="text-sm text-slate-500">
          {vi
            ? "Lịch hẹn này không có bác sĩ, không đổi lịch được ở đây."
            : "This appointment has no doctor, so it cannot be rescheduled here."}
        </p>
      );
    }
    if (slotsQuery.isLoading) {
      return (
        <div className="space-y-2" aria-busy="true">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="h-9 animate-pulse rounded-lg bg-slate-200" />
          ))}
        </div>
      );
    }
    if (slotsQuery.isError) {
      return (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
        >
          <span>{vi ? "Không tải được khung giờ." : "Could not load time slots."}</span>
          <button
            type="button"
            className={styles.actionBtnDanger}
            onClick={() => void slotsQuery.refetch()}
          >
            <RotateCcw size={13} aria-hidden="true" />
            {vi ? "Thử lại" : "Retry"}
          </button>
        </div>
      );
    }
    const shifts = slotsQuery.danhSachCaKham.filter((shift) => shift.khungGio.length > 0);
    if (shifts.length === 0) {
      return (
        <p className="text-sm text-slate-500">
          {vi
            ? "Bác sĩ không có ca trống ngày này."
            : "No open slots for this doctor on this day."}
        </p>
      );
    }
    return (
      <div className="space-y-3">
        {shifts.map((shift) => (
          <div key={shift.idLichLamViec}>
            <p className="mb-1.5 text-xs font-semibold text-slate-600">
              {shift.gioBatDau.slice(0, 5)}–{shift.gioKetThuc.slice(0, 5)} ·{" "}
              {shift.phongKham.tenPhong}
            </p>
            <TimeSlotButtons
              slots={shift.khungGio}
              selected={slot?.idLichLamViec === shift.idLichLamViec ? slot.gioBatDau : null}
              currentStart={
                shift.idLichLamViec === row.idLichLamViec ? row.gioBatDauKhung : undefined
              }
              onSelect={(gioBatDau) => {
                setSlot({ idLichLamViec: shift.idLichLamViec, gioBatDau });
                setFieldError("");
              }}
            />
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <Modal
        isOpen
        onClose={onClose}
        onDismiss={guard.requestClose}
        closeOnBackdropClick
        busy={mutation.isPending}
        maxWidth="lg"
        title={`${vi ? "Đổi lịch hẹn" : "Reschedule appointment"} ${row.maTraCuu}`}
        description={
          <>
            {row.benhNhan.hoTen} · {row.bacSi?.hoTen ?? "—"} ·{" "}
            {formatFullDate(row.gioKhamDuKien, lang)} {timeOf(row.gioBatDauKhung)}–
            {timeOf(row.gioKetThucKhung)}
          </>
        }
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
              className={styles.actionBtnTeal}
              disabled={mutation.isPending || !doctorId}
            >
              {mutation.isPending
                ? vi
                  ? "Đang đổi lịch..."
                  : "Rescheduling..."
                : vi
                  ? "Đổi lịch"
                  : "Reschedule"}
            </button>
          </>
        }
      >
        <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-4">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            <span>{vi ? "Ngày khám mới" : "New date"}</span>
            <DateField
              value={day}
              min={today}
              allowClear={false}
              onChange={(value) => {
                if (!value) return;
                setDay(value);
                setSlot(null);
              }}
              className="w-44"
            />
          </label>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">
              {vi ? "Khung giờ" : "Time slot"}
            </legend>
            {renderSlots()}
          </fieldset>

          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            <span>{vi ? "Lý do đổi lịch" : "Reason"}</span>
            <textarea
              id={`${FORM_ID}-reason`}
              rows={3}
              maxLength={REASON_MAX}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-teal-600 focus:outline-none"
            />
            <span className="flex justify-between gap-2 text-xs font-normal">
              <span className="text-rose-700">{fieldError}</span>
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
