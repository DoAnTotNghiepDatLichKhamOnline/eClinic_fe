import { useState } from "react";
import { useDanhSachChuyenKhoa } from "@/hooks/useCatalog";
import { Pagination } from "@/shared/components/ui/Pagination";
import type { DanhGiaQuanTriResponse } from "@/types/booking.type";
import { useAdminDoctorList } from "../hooks/useAdminDoctorList";
import { useAdminReviewList, useAdminReviewSummary } from "../hooks/useAdminReviews";
import { useReviewFilters, type ReviewStarFilter } from "../hooks/useReviewFilters";
import { ReviewDetailModal } from "./reviews/ReviewDetailModal";
import { ReviewFilterBar } from "./reviews/ReviewFilterBar";
import { ReviewSummaryCards } from "./reviews/ReviewSummaryCards";
import { ReviewsTable } from "./reviews/ReviewsTable";

interface DoctorReviewsTabProps {
  vi: boolean;
}

/**
 * The "Đánh giá" tab: filters (in the URL), a summary of the filtered reviews, a server-paged
 * table and a detail modal. Mounted only while the tab is open.
 */
export function DoctorReviewsTab({ vi }: DoctorReviewsTabProps) {
  const filters = useReviewFilters();
  const enabled = filters.rangeError === null;
  const listQuery = useAdminReviewList(filters.listParams, enabled);
  const summaryQuery = useAdminReviewSummary(filters.summaryParams, enabled);
  const doctors = useAdminDoctorList({}, true).data ?? [];
  const specialties = useDanhSachChuyenKhoa({ kichThuoc: 100 }).danhSach;

  // The row last opened, or as a mutation returned it; the current page's copy wins so a
  // refetch refreshes the modal, and the mutation copy keeps it right once the row leaves the page.
  const [selected, setSelected] = useState<DanhGiaQuanTriResponse | null>(null);

  const page = listQuery.data?.duLieu;
  const rows = page?.noiDung ?? [];
  const selectedReview = selected
    ? (rows.find((row) => row.id === selected.id) ?? selected)
    : null;

  const toggleStars = (stars: ReviewStarFilter) =>
    filters.setFilter("rstars", filters.stars === stars ? undefined : stars);

  return (
    <>
      <ReviewFilterBar
        filters={filters}
        doctors={doctors}
        specialties={specialties}
        vi={vi}
      />
      <ReviewSummaryCards
        summary={summaryQuery.data?.duLieu}
        isLoading={enabled && summaryQuery.isLoading}
        isError={summaryQuery.isError}
        onRetry={() => void summaryQuery.refetch()}
        stars={filters.stars}
        onToggleStars={toggleStars}
        vi={vi}
      />
      <ReviewsTable
        rows={rows}
        isLoading={enabled && listQuery.isLoading}
        isError={listQuery.isError}
        onRetry={() => void listQuery.refetch()}
        hasActiveFilters={filters.hasActiveFilters}
        onResetFilters={filters.resetFilters}
        onOpenDetail={setSelected}
        vi={vi}
      />
      {page && (
        <Pagination
          currentPage={page.trang}
          totalPages={page.tongSoTrang}
          totalElements={page.tongSoPhanTu}
          pageSize={page.kichThuoc}
          onPageChange={filters.setPage}
        />
      )}
      {selectedReview && (
        <ReviewDetailModal
          review={selectedReview}
          onClose={() => setSelected(null)}
          onReviewChange={setSelected}
          vi={vi}
        />
      )}
    </>
  );
}
