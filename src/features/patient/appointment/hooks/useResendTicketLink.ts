import { useEffect, useState } from "react";
import { message } from "antd";
import { patientBookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { getApiErrorMessage } from "@/utils/apiError";

/** Seconds the resend button stays disabled after a send (the backend allows 3 sends per code per hour). */
const RESEND_COOLDOWN_SECONDS = 30;

/**
 * One-click "Gửi lại link" on the e-ticket: resends the ticket link by SMS and email on file.
 * Success → a toast naming the masked destinations, then a cooldown. Failures (429, no contact) stay in `error`
 * so the page can show them inline.
 */
export function useResendTicketLink(maPhieuKham: string) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  // After a reschedule the same view switches to the new token.
  useEffect(() => {
    setBusy(false);
    setError("");
    setSecondsLeft(0);
  }, [maPhieuKham]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const resend = async () => {
    if (busy || secondsLeft > 0) return;
    setError("");
    setBusy(true);
    try {
      const response = await patientBookingService.guiLaiLienKetPhieuKham(maPhieuKham);
      if (!response.thanhCong) throw new Error(response.thongDiep);
      const phone = response.duLieu?.soDienThoaiDaGui ?? null;
      const email = response.duLieu?.emailDaGui ?? null;
      if (!phone && !email) {
        setError(
          t({
            en: "This appointment has no phone number or email to send to. Please contact the reception desk.",
            vi: "Lịch hẹn chưa có số điện thoại hoặc email để gửi. Vui lòng liên hệ quầy tiếp đón.",
          }),
        );
        return;
      }
      const copy =
        phone && email
          ? t({
              en: "Ticket link sent by SMS to {p} and by email to {e}.",
              vi: "Đã gửi lại liên kết phiếu khám qua SMS tới {p} và email {e}.",
            })
          : phone
            ? t({
                en: "Ticket link sent by SMS to {p}.",
                vi: "Đã gửi lại liên kết phiếu khám qua SMS tới {p}.",
              })
            : t({
                en: "Ticket link sent by email to {e}.",
                vi: "Đã gửi lại liên kết phiếu khám tới email {e}.",
              });
      message.success({
        content: copy.replace("{p}", phone ?? "").replace("{e}", email ?? ""),
        duration: 6,
      });
      setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    } catch (cause) {
      setError(
        getApiErrorMessage(
          cause,
          t({
            en: "Could not resend the link. Please try again.",
            vi: "Không thể gửi lại liên kết. Vui lòng thử lại.",
          }),
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  return { resend, busy, secondsLeft, error };
}
