import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminBookingService } from "@/services/booking";
import type { TheoDoiDanhGiaRequest } from "@/types/booking.type";
import { adminReviewsKey } from "./useAdminReviews";

const moderationKey = [...adminReviewsKey, "moderate"] as const;

/** True while any hide, unhide or follow-up save is in flight (the modal must not close then). */
export function useReviewModerationPending() {
  return useIsMutating({ mutationKey: moderationKey }) > 0;
}

/** Hide / unhide / follow-up history of one review, newest first. */
export function useReviewHistory(id: number) {
  return useQuery({
    queryKey: [...adminReviewsKey, "history", id],
    queryFn: () => adminBookingService.getLichSuDanhGia(id),
  });
}

/**
 * Hide, unhide and follow-up of a review. Every outcome, failure included, invalidates the
 * whole review cache (list, summary, history), so a 409 from another admin's change refetches
 * the current state.
 */
export function useReviewModeration() {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: adminReviewsKey });

  const hide = useMutation({
    mutationFn: ({ id, lyDo }: { id: number; lyDo: string }) =>
      adminBookingService.anDanhGia(id, { lyDo }),
    mutationKey: moderationKey,
    onSettled: refresh,
  });

  const unhide = useMutation({
    mutationFn: ({ id, lyDo }: { id: number; lyDo: string }) =>
      adminBookingService.hienLaiDanhGia(id, { lyDo }),
    mutationKey: moderationKey,
    onSettled: refresh,
  });

  const saveFollowUp = useMutation({
    mutationFn: ({ id, body }: { id: number; body: TheoDoiDanhGiaRequest }) =>
      adminBookingService.capNhatTheoDoiDanhGia(id, body),
    mutationKey: moderationKey,
    onSettled: refresh,
  });

  return { hide, unhide, saveFollowUp };
}
