import { useState, type FormEvent } from "react";
import { message } from "antd";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { patientBookingService } from "@/services/booking";

type CancelAppointmentFormProps = {
  maPhieuKham: string;
  /** Signed-in patient: cancels as the account owner. Guest: the slip token is enough. */
  isPatientAccount: boolean;
  /** "inline": the slip's bordered box with its own title and ✕. "dialog": a Modal supplies both. */
  variant: "inline" | "dialog";
  onClose: () => void;
  /** Runs after the API confirms the cancel, while the submit button still shows busy. */
  onCancelled: () => void | Promise<void>;
  onBusyChange?: (busy: boolean) => void;
};

/** Cancel-with-reason form, shared by the slip /phieu-kham/:ma and the My appointments card dialog. */
export function CancelAppointmentForm({
  maPhieuKham,
  isPatientAccount,
  variant,
  onClose,
  onCancelled,
  onBusyChange,
}: CancelAppointmentFormProps) {
  const { lang, t } = useLanguage();
  const vi = lang === "vi";
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const updateBusy = (next: boolean) => {
    setBusy(next);
    onBusyChange?.(next);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateBusy(true);
    setError("");
    try {
      const response = isPatientAccount
        ? await patientBookingService.huyLichHen(maPhieuKham, {
            lyDo: reason || undefined,
          })
        : await patientBookingService.huyPhieuKhamKhach(maPhieuKham, {
            lyDo: reason || undefined,
          });
      if (!response.thanhCong) throw new Error(response.thongDiep);
      message.success(
        t({ en: "Appointment cancelled.", vi: "Đã hủy lịch khám." }),
      );
      await onCancelled();
    } catch (cause) {
      setError(
        (cause as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep ??
          (cause instanceof Error ? cause.message : "Request failed"),
      );
    } finally {
      updateBusy(false);
    }
  };

  return (
    <form
      className={
        variant === "inline"
          ? "rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4"
          : "space-y-4"
      }
      onSubmit={(event) => void submit(event)}
    >
      {variant === "inline" && (
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <h2 className="text-sm font-bold text-slate-900">
            {t({ en: "Cancel appointment", vi: "Hủy lịch khám" })}
          </h2>
          <button
            type="button"
            className="text-xs text-slate-500 hover:text-slate-800"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
      )}

      <label className="grid gap-1 text-xs font-semibold text-slate-700">
        {t({
          en: "Reason (optional)",
          vi: "Lý do hủy (không bắt buộc)",
        })}
        <textarea
          rows={3}
          className="rounded-lg border bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
          placeholder={vi ? "Nhập lý do nếu có..." : "Enter reason..."}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </label>

      {error && (
        <p role="alert" className="text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}

      <p className="text-xs text-slate-500">
        {t({
          en: "A cancellation confirmation will be sent by SMS and email.",
          vi: "Xác nhận hủy sẽ được gửi qua SMS và email của lịch hẹn.",
        })}
      </p>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-60 sm:min-h-0"
          onClick={onClose}
          disabled={variant === "dialog" && busy}
        >
          {t({ en: "Cancel", vi: "Đóng" })}
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-60 sm:min-h-0"
        >
          {busy && <Loader2 size={13} className="animate-spin" />}
          {vi ? "Xác nhận hủy" : "Confirm Cancel"}
        </button>
      </div>
    </form>
  );
}
