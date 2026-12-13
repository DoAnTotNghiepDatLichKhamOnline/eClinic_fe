import { useCallback, useState } from "react";
import { ExternalLink } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDiscardGuard } from "@/hooks/useDiscardGuard";
import { DiscardChangesDialog } from "@/shared/components/ui/DiscardChangesDialog";
import { Modal } from "@/shared/components/ui/Modal";
import { formatDateTime, formatFullDate } from "@/utils/dateFormatting";
import type { DanhGiaQuanTriResponse } from "@/types/booking.type";
import { Field, SectionHeading } from "../../../components/DetailFields";
import { visitDetailPath, type VisitNavState } from "../../../operations/visitRoutes";
import { useReviewModerationPending } from "../../hooks/useReviewModeration";
import { ReviewFollowUpSection } from "./ReviewFollowUpSection";
import { ReviewHistoryList } from "./ReviewHistoryList";
import { ReviewModerationSection } from "./ReviewModerationSection";
import { StarRating } from "./StarRating";
import styles from "../../../AdminDashboardPage.module.css";

interface ReviewDetailModalProps {
  review: DanhGiaQuanTriResponse;
  onClose: () => void;
  /** A hide, unhide or follow-up save returned this row; keep showing it even if it left the page. */
  onReviewChange: (review: DanhGiaQuanTriResponse) => void;
  vi: boolean;
}

/**
 * One review in full, read from its table row: the review, the visit it rates, then moderation,
 * follow-up (1–2★ only) and the action history. Backdrop / Escape ask first while a reason or
 * note is typed, and nothing closes the modal while a save is in flight.
 */
export function ReviewDetailModal({ review, onClose, onReviewChange, vi }: ReviewDetailModalProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const lang = vi ? "vi" : "en";
  const edited = review.ngayCapNhat !== review.ngayTao;
  const busy = useReviewModerationPending();

  const [moderationDirty, setModerationDirty] = useState(false);
  const [followUpDirty, setFollowUpDirty] = useState(false);
  const onModerationDirty = useCallback((dirty: boolean) => setModerationDirty(dirty), []);
  const onFollowUpDirty = useCallback((dirty: boolean) => setFollowUpDirty(dirty), []);
  const guard = useDiscardGuard(moderationDirty || followUpDirty, onClose);

  // Reviews exist only on finished visits, so the visit page always exists.
  const openVisit = () =>
    navigate(visitDetailPath(review.idHoSoBenhNhan, review.id), {
      state: { from: location.pathname + location.search } satisfies VisitNavState,
    });

  return (
    <>
      <Modal
        isOpen
        onClose={onClose}
        onDismiss={guard.requestClose}
        closeOnBackdropClick
        busy={busy}
        title={vi ? "Chi tiết đánh giá" : "Review details"}
        maxWidth="lg"
        footer={
          <>
            <button
              type="button"
              className={styles.actionBtnOutline}
              onClick={guard.requestClose}
              disabled={busy}
            >
              {vi ? "Đóng" : "Close"}
            </button>
            <button
              type="button"
              className={styles.actionBtnOutline}
              onClick={openVisit}
              disabled={busy}
            >
              <ExternalLink size={13} aria-hidden="true" />
              {vi ? "Xem lượt khám" : "View visit"}
            </button>
          </>
        }
      >
        <div className="space-y-6">
          <section>
            <SectionHeading>{vi ? "Đánh giá" : "Review"}</SectionHeading>
            <StarRating stars={review.soSao} vi={vi} size="lg" />
            {review.nhanXet ? (
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-800">
                {review.nhanXet}
              </p>
            ) : (
              <p className="mt-2 text-sm italic text-slate-400">
                {vi ? "Không có nhận xét" : "No comment"}
              </p>
            )}
            <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={vi ? "Gửi lúc" : "Submitted"}>
                {formatDateTime(review.ngayTao, lang)}
              </Field>
              <Field label={vi ? "Sửa lần cuối" : "Last edited"}>
                {edited ? formatDateTime(review.ngayCapNhat, lang) : vi ? "Chưa sửa" : "Not edited"}
              </Field>
            </dl>
          </section>

          <section>
            <SectionHeading>{vi ? "Lượt khám" : "Visit"}</SectionHeading>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={vi ? "Mã lịch hẹn" : "Appointment code"}>
                <span className="font-mono">{review.maTraCuu}</span>
              </Field>
              <Field label={vi ? "Ngày khám" : "Visit date"}>
                {formatFullDate(review.ngayKham, lang)}
              </Field>
              <Field label={vi ? "Bác sĩ" : "Doctor"}>
                {review.tenBacSi} · {review.tenChuyenKhoa}
              </Field>
              <Field label={vi ? "Bệnh nhân" : "Patient"}>{review.tenBenhNhan}</Field>
            </dl>
          </section>

          <ReviewModerationSection
            review={review}
            vi={vi}
            onReviewChange={onReviewChange}
            onDirtyChange={onModerationDirty}
          />
          <ReviewFollowUpSection
            review={review}
            vi={vi}
            onReviewChange={onReviewChange}
            onDirtyChange={onFollowUpDirty}
          />
          <ReviewHistoryList reviewId={review.id} vi={vi} />
        </div>
      </Modal>
      <DiscardChangesDialog {...guard.dialog} />
    </>
  );
}
