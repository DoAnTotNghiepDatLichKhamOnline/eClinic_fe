import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { getApiErrorMessage, isVersionConflict } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";
import { formatDateTime } from "@/utils/dateFormatting";
import type { DanhGiaQuanTriResponse } from "@/types/booking.type";
import { Field, SectionHeading } from "../../../components/DetailFields";
import { useReviewModeration } from "../../hooks/useReviewModeration";
import {
  CHIP_BASE,
  CHIP_EMERALD,
  CHIP_SLATE,
  HIDE_GROUNDS_EN,
  HIDE_GROUNDS_VI,
} from "../../reviewLabels";
import styles from "../../../AdminDashboardPage.module.css";

interface ReviewModerationSectionProps {
  review: DanhGiaQuanTriResponse;
  vi: boolean;
  /** The row as the server returned it after a hide or unhide. */
  onReviewChange: (review: DanhGiaQuanTriResponse) => void;
  /** True while a reason is typed but not submitted. */
  onDirtyChange: (dirty: boolean) => void;
}

const REASON_MAX = 500;
const disabledLook = "disabled:cursor-not-allowed disabled:opacity-60";

/**
 * "Kiểm duyệt": whether the review counts publicly, and hide / unhide with a required reason,
 * inline under the status. The patient's text is never edited.
 */
export function ReviewModerationSection({
  review,
  vi,
  onReviewChange,
  onDirtyChange,
}: ReviewModerationSectionProps) {
  const lang = vi ? "vi" : "en";
  const { hide, unhide } = useReviewModeration();
  const hidden = review.kiemDuyet.daAn;
  const formId = `review-moderation-${review.id}`;

  /** The action the open form performs, fixed when it opens: a refetch must not flip it. */
  const [action, setAction] = useState<"hide" | "unhide" | null>(null);
  const open = action !== null;
  const unhiding = action === "unhide";
  const mutation = unhiding ? unhide : hide;
  /** Someone else already did it; the form can only be cancelled. */
  const stale = open && hidden === (action === "hide");
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const dirty = open && reason.trim().length > 0;
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const closeForm = () => {
    setAction(null);
    setReason("");
    setReasonError("");
    setSubmitError("");
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setReasonError(vi ? "Nhập lý do." : "Enter a reason.");
      document.getElementById(`${formId}-reason`)?.focus();
      return;
    }
    setReasonError("");
    setSubmitError("");
    mutation.mutate(
      { id: review.id, lyDo: trimmed },
      {
        onSuccess: (res) => {
          notifyAuth(
            "success",
            vi ? "Thành công" : "Success",
            res.thongDiep ||
              (unhiding
                ? vi ? "Đã hiện lại đánh giá" : "Review visible again"
                : vi ? "Đã ẩn đánh giá" : "Review hidden"),
          );
          closeForm();
          if (res.duLieu) onReviewChange(res.duLieu);
        },
        onError: (cause) => {
          const message = getApiErrorMessage(
            cause,
            vi ? "Không lưu được thao tác." : "Could not save the action.",
          );
          setSubmitError(
            isVersionConflict(cause)
              ? `${message} ${vi ? "Dữ liệu mới nhất đã được tải lại." : "The latest data was reloaded."}`
              : message,
          );
        },
      },
    );
  };

  return (
    <section>
      <SectionHeading>{vi ? "Kiểm duyệt" : "Moderation"}</SectionHeading>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`${CHIP_BASE} ${hidden ? CHIP_SLATE : CHIP_EMERALD}`}>
          {hidden
            ? vi ? "Đã ẩn khỏi trang công khai" : "Hidden from public pages"
            : vi ? "Đang hiển thị công khai" : "Publicly visible"}
        </span>
        {!open && (
          <button
            type="button"
            className={hidden ? styles.actionBtnOutline : styles.actionBtnDanger}
            onClick={() => setAction(hidden ? "unhide" : "hide")}
          >
            {hidden ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />}
            {hidden ? (vi ? "Hiện lại" : "Unhide") : vi ? "Ẩn đánh giá" : "Hide review"}
          </button>
        )}
      </div>

      {hidden && (
        <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={vi ? "Lý do ẩn" : "Reason for hiding"}>
            <span className="whitespace-pre-wrap">{review.kiemDuyet.lyDo}</span>
          </Field>
          <Field label={vi ? "Ẩn bởi" : "Hidden by"}>
            {review.kiemDuyet.quanTri?.hoTen ?? "—"} · {formatDateTime(review.kiemDuyet.luc, lang)}
          </Field>
        </dl>
      )}

      {open && (
        <form
          id={formId}
          onSubmit={handleSubmit}
          noValidate
          className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
        >
          {!unhiding && (
            <p className="text-xs text-slate-600">{vi ? HIDE_GROUNDS_VI : HIDE_GROUNDS_EN}</p>
          )}
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            <span>
              {unhiding ? (vi ? "Lý do hiện lại" : "Reason for unhiding") : vi ? "Lý do ẩn" : "Reason for hiding"}
            </span>
            <textarea
              id={`${formId}-reason`}
              rows={3}
              maxLength={REASON_MAX}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              aria-invalid={Boolean(reasonError)}
              aria-describedby={`${formId}-reason-hint`}
              disabled={mutation.isPending}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal focus:border-teal-600 focus:outline-none"
            />
            <span id={`${formId}-reason-hint`} className="flex justify-between gap-2 text-xs font-normal">
              <span className="text-rose-700">{reasonError}</span>
              <span className="tabular-nums text-slate-500">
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
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={`${styles.actionBtnOutline} ${disabledLook}`}
              onClick={closeForm}
              disabled={mutation.isPending}
            >
              {vi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="submit"
              className={`${unhiding ? styles.actionBtnTeal : styles.actionBtnDanger} ${disabledLook}`}
              disabled={mutation.isPending || stale}
            >
              {mutation.isPending
                ? unhiding
                  ? vi ? "Đang hiện lại..." : "Unhiding..."
                  : vi ? "Đang ẩn..." : "Hiding..."
                : unhiding
                  ? vi ? "Xác nhận hiện lại" : "Confirm unhide"
                  : vi ? "Xác nhận ẩn" : "Confirm hide"}
            </button>
          </div>
        </form>
      )}

      <p className="mt-2 text-[11px] text-slate-500">
        {vi
          ? "Nội dung bệnh nhân viết không bao giờ bị sửa. Đánh giá đã ẩn không tính vào điểm công khai, danh sách và tổng quan của bác sĩ."
          : "The patient's text is never edited. A hidden review is left out of the public rating and the doctor's list and overview."}
      </p>
    </section>
  );
}
