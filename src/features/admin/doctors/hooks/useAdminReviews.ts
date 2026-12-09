import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminBookingService } from "@/services/booking";
import type {
  BoLocDanhGiaQuanTriParams,
  GetDanhGiaQuanTriParams,
} from "@/types/booking.type";

/** Root key of every admin review query; a review mutation invalidates this. */
export const adminReviewsKey = ["booking", "admin-reviews"] as const;

/** One page of reviews; the previous page stays on screen while the next one loads. */
export function useAdminReviewList(listParams: GetDanhGiaQuanTriParams, enabled: boolean) {
  return useQuery({
    queryKey: [...adminReviewsKey, "list", listParams],
    queryFn: () => adminBookingService.getDanhGiaQuanTri(listParams),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Average, count, per-star distribution and low-star count for the filters, ignoring stars. */
export function useAdminReviewSummary(
  summaryParams: BoLocDanhGiaQuanTriParams,
  enabled: boolean,
) {
  return useQuery({
    queryKey: [...adminReviewsKey, "summary", summaryParams],
    queryFn: () => adminBookingService.getTongQuanDanhGiaQuanTri(summaryParams),
    // Keep the cards steady while filters change or a date range is being fixed.
    placeholderData: keepPreviousData,
    enabled,
  });
}
