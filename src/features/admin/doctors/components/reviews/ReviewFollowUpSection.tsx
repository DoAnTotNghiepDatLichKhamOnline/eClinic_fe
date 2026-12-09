import { useEffect, useState, type FormEvent } from "react";
import { getApiErrorMessage, isVersionConflict } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";
import { formatDateTime } from "@/utils/dateFormatting";
import type { DanhGiaQuanTriResponse, TrangThaiTheoDoiDanhGia } from "@/types/booking.type";
import { SectionHeading } from "../../../components/DetailFields";
import { useReviewModeration } from "../../hooks/useReviewModeration";
import { FOLLOW_UP_LABELS, FOLLOW_UP_STATUSES } from "../../reviewLabels";
import styles from "../../../AdminDashboardPage.module.css";

type FollowUp = NonNullable<DanhGiaQuanTriResponse["theoDoi"]>;

interface ReviewFollowUpSectionProps {
  review: DanhGiaQuanTriResponse;
  vi: boolean;
  /** The row as the server returned it after a save. */
  onReviewChange: (review: DanhGiaQuanTriResponse) => void;
  /** True while the status or note differs from what is saved. */
  onDirtyChange: (dirty: boolean) => void;
}

const NOTE_MAX = 1000;

/**
 * "Theo dõi xử lý" of a 1–2 star review: status and internal note. Renders nothing for 3–5 stars.
 * The form remounts when the saved follow-up changes, so it always starts from the server copy.
 */
export function ReviewFollowUpSection({
  review,
  vi,
  onReviewChange,
  onDirtyChange,
}: ReviewFollowUpSectionProps) {
  if (!review.theoDoi) return null;
  return (
    <FollowUpForm
      key={`${review.id}-${review.theoDoi.luc ?? "new"}`}
      reviewId={review.id}
      followUp={review.theoDoi}
      vi={vi}
      onReviewChange={onReviewChange}
      onDirtyChange={onDirtyChange}
    />
  );
}

interface FollowUpFormProps extends Omit<ReviewFollowUpSectionProps, "review"> {
  reviewId: number;
  followUp: FollowUp;
}

function FollowUpForm({ reviewId, followUp, vi, onReviewChange, onDirtyChange }: FollowUpFormProps) {
  const lang = vi ? "vi" : "en";
  const { saveFollowUp } = useReviewModeration();
  const formId = `review-follow-up-${reviewId}`;

  const [status, setStatus] = useState<TrangThaiTheoDoiDanhGia>(followUp.trangThai);
  const [note, setNote] = useState(followUp.ghiChu ?? "");
  const [submitError, setSubmitError] = useState("");

  const dirty = status !== followUp.trangThai || note.trim() !== (followUp.ghiChu ?? "");
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  // A remount (new saved copy) or closing the modal leaves nothing unsaved behind.
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitError("");
    saveFollowUp.mutate(
      { id: reviewId, body: { trangThai: status, ghiChu: note.trim() || null } },
      {
        onSuccess: (res) => {
          notifyAuth(
            "success",
            vi ? "Thành công" : "Success",
            res.thongDiep || (vi ? "Đã lưu theo dõi xử lý" : "Follow-up saved"),
          );
          if (res.duLieu) onReviewChange(res.duLieu);
        },
        onError: (cause) => {
          const message = getApiErrorMessage(
            cause,
            vi ? "Không lưu được theo dõi xử lý." : "Could not save the follow-up.",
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
      <SectionHeading>{vi ? "Theo dõi xử lý" : "Follow-up"}</SectionHeading>
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-3">
        <div
          role="radiogroup"
          aria-label={vi ? "Trạng thái theo dõi" : "Follow-up status"}
          className="flex flex-wrap gap-2"
        >
          {FOLLOW_UP_STATUSES.map((item) => {
            const checked = status === item;
            return (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => setStatus(item)}
                disabled={saveFollowUp.isPending}
                className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-colors disabled:cursor-not-allowed ${
                  checked
                    ? `${FOLLOW_UP_LABELS[item].chip} ring-1 ring-current`
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {vi ? FOLLOW_UP_LABELS[item].vi : FOLLOW_UP_LABELS[item].en}
              </button>
            );
          })}
        </div>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          <span>{vi ? "Ghi chú nội bộ" : "Internal note"}</span>
          <textarea
            rows={3}
            maxLength={NOTE_MAX}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-describedby={`${formId}-note-hint`}
            disabled={saveFollowUp.isPending}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-teal-600 focus:outline-none"
          />
          <span id={`${formId}-note-hint`} className="flex justify-between gap-2 text-xs font-normal">
            <span className="text-slate-500">
              {vi
                ? "Chỉ quản trị viên thấy; không gửi cho bệnh nhân hay bác sĩ."
                : "Admins only; never sent to the patient or the doctor."}
            </span>
            <span className="tabular-nums text-slate-500">
              {note.length}/{NOTE_MAX}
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">
            {followUp.luc
              ? `${vi ? "Cập nhật lần cuối" : "Last updated"}: ${followUp.quanTri?.hoTen ?? "—"} · ${formatDateTime(followUp.luc, lang)}`
              : vi
                ? "Chưa cập nhật"
                : "Not updated yet"}
          </span>
          <button
            type="submit"
            className={styles.actionBtnPrimary}
            disabled={!dirty || saveFollowUp.isPending}
          >
            {saveFollowUp.isPending
              ? vi
                ? "Đang lưu..."
                : "Saving..."
              : vi
                ? "Lưu theo dõi"
                : "Save follow-up"}
          </button>
        </div>
      </form>
    </section>
  );
}
