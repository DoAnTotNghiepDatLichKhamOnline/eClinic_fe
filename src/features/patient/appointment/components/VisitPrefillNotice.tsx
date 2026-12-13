import { CircleAlert, CircleCheck } from "lucide-react";
import { formatIsoToDob } from "../appointment.utils";
import type { VisitPrefillKind } from "../appointment.utils";
import type { VisitPrefillStatus, VisitPrefillTimeNote } from "../hooks/useVisitPrefill";

type VisitPrefillNoticeProps = {
  lang: "vi" | "en";
  kind: VisitPrefillKind;
  status: VisitPrefillStatus;
  maTraCuu: string;
  requestedTime: string;
  timeNote: VisitPrefillTimeNote;
  targetDate: string;
  targetTime: string;
};

type NoticeContent = Omit<VisitPrefillNoticeProps, "lang">;

function filledText(
  { kind, maTraCuu, requestedTime, timeNote, targetDate, targetTime }: NoticeContent,
  vi: boolean,
): string {
  const date = formatIsoToDob(targetDate);
  const check = vi ? "Kiểm tra thông tin rồi bấm xác nhận." : "Check the details, then confirm.";
  if (kind === "followup") {
    return vi
      ? `Đặt lịch tái khám theo phiếu ${maTraCuu}: đã điền sẵn bác sĩ, ngày ${date} lúc ${targetTime}. ${check}`
      : `Follow-up for ${maTraCuu}: doctor, ${date} at ${targetTime} are filled in. ${check}`;
  }
  // Đặt lại lịch: ngày trống gần nhất; có giờ yêu cầu mà giờ đó không trống thì nói đã đổi sang giờ nào
  const timeChange =
    timeNote === "full" || timeNote === "not-offered"
      ? vi
        ? ` (khung ${requestedTime} không còn trống — đã chọn ${targetTime})`
        : ` (${requestedTime} isn't free, so ${targetTime} is selected)`
      : "";
  return vi
    ? `Đặt lại lịch ${maTraCuu}: đã chọn ngày trống gần nhất của bác sĩ, ${date} lúc ${targetTime}${timeChange}. ${check}`
    : `Rebooking ${maTraCuu}: the doctor's nearest free slot, ${date} at ${targetTime}, is filled in${timeChange}. ${check}`;
}

function noticeText(content: NoticeContent, vi: boolean): string {
  switch (content.status) {
    case "filled":
      return filledText(content, vi);
    case "slot-unavailable":
      return vi
        ? "Không tìm được khung giờ trống của bác sĩ. Chọn ngày và khung giờ."
        : "Couldn't find a free slot with the doctor. Pick a date and time.";
    case "no-free-day":
      return vi
        ? "Bác sĩ chưa có ngày trống trong thời gian được đặt trước. Chọn bác sĩ khác hoặc quay lại sau."
        : "The doctor has no free day in the booking window. Choose another doctor or check back later.";
    case "lookup-failed":
      return vi
        ? "Không tải được lịch hẹn cũ. Vui lòng chọn thông tin đặt lịch."
        : "Couldn't load the original appointment. Please fill in the booking.";
    default:
      return "";
  }
}

/**
 * Ghi chú trên trang đặt lịch khi mở từ nút "Đặt lịch tái khám" / "Đặt lại lịch": đã điền gì, hoặc vì sao chưa
 * điền được. Ngày tái khám không dùng được thì không có ghi chú: lỗi nằm ngay ô ngày khám.
 */
export function VisitPrefillNotice({ lang, ...content }: VisitPrefillNoticeProps) {
  const text = noticeText(content, lang === "vi");
  if (!text) return null;
  const filled = content.status === "filled";
  const Icon = filled ? CircleCheck : CircleAlert;
  return (
    <div
      role="status"
      className={`mb-6 flex items-start gap-3 rounded-2xl border p-4 text-sm leading-relaxed ${
        filled
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-amber-300 bg-amber-50 text-amber-950"
      }`}
    >
      <Icon
        size={20}
        aria-hidden="true"
        className={`mt-0.5 shrink-0 ${filled ? "text-emerald-700" : "text-amber-700"}`}
      />
      <p>{text}</p>
    </div>
  );
}
