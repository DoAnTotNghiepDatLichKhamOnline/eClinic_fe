import { AlertCircle, Loader2, PhoneCall, PlusCircle } from "lucide-react";
import { Modal } from "@/shared/components/ui/Modal";
import { DiscardChangesDialog } from "@/shared/components/ui/DiscardChangesDialog";
import { useLanguage } from "@/shared/context/LanguageContext";
import { useDiscardGuard } from "@/hooks/useDiscardGuard";
import type { CaLamViecResponse } from "@/types/booking.type";
import { useBookOnBehalfForm } from "../hooks/useBookOnBehalfForm";
import { BookOnBehalfShiftSection } from "./book-on-behalf/BookOnBehalfShiftSection";
import { BookOnBehalfPatientSection } from "./book-on-behalf/BookOnBehalfPatientSection";
import { BookOnBehalfResult } from "./book-on-behalf/BookOnBehalfResult";

export interface AdminBookOnBehalfModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialShift?: CaLamViecResponse | null;
}

/**
 * Counter / hotline booking on a patient's behalf (POST /api/booking/quan-tri/lich-hen).
 * Backdrop click and Escape close it, after a discard confirmation when the form has been typed in;
 * nothing closes it while the booking is being sent.
 */
export function AdminBookOnBehalfModal({
  isOpen,
  onClose,
  onSuccess,
  initialShift,
}: AdminBookOnBehalfModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const form = useBookOnBehalfForm({ isOpen, initialShift, onSuccess });

  const handleClose = () => {
    form.reset();
    onClose();
  };
  const guard = useDiscardGuard(form.dirty && !form.created, handleClose);

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        onDismiss={guard.requestClose}
        closeOnBackdropClick
        busy={form.isSubmitting}
        maxWidth="xl"
        title={
          <div className="flex items-center gap-2 text-slate-800">
            <PhoneCall className="w-5 h-5 text-teal-600" />
            <span>
              {vi
                ? "Tiếp nhận & Đặt lịch tại quầy / Hotline"
                : "Reception & Booking on Behalf (Counter / Hotline)"}
            </span>
          </div>
        }
      >
        {form.created ? (
          <BookOnBehalfResult ticket={form.created} onBookAnother={form.reset} onClose={handleClose} />
        ) : (
          <form onSubmit={form.submit} noValidate className="space-y-5 pt-1">
            {form.banner && (
              <div
                role="alert"
                className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <p className="font-semibold">{form.banner.message}</p>
                  {form.banner.details.length > 0 && (
                    <ul className="mt-1 list-disc pl-4 space-y-0.5">
                      {form.banner.details.map((detail) => (
                        <li key={detail}>{detail}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            <BookOnBehalfShiftSection form={form} initialShift={initialShift} />
            <BookOnBehalfPatientSection form={form} />

            <div className="flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleClose}
                disabled={form.isSubmitting}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition disabled:opacity-50"
              >
                {vi ? "Hủy" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={form.isSubmitting}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-lg shadow-sm transition"
              >
                {form.isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{vi ? "Đang tiếp nhận..." : "Processing..."}</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>{vi ? "Xác nhận đặt lịch thay" : "Confirm Booking"}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </Modal>
      <DiscardChangesDialog {...guard.dialog} />
    </>
  );
}
