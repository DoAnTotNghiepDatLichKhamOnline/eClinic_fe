import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { adminBookingService } from "@/services/booking";
import { specialtyService } from "@/services/catalog";
import { useLanguage } from "@/shared/context/LanguageContext";
import { Pagination } from "@/shared/components/ui/Pagination";
import { ReissueTicketModal } from "@/shared/components/booking/ReissueTicketModal";
import type { LichHenQuanTriResponse } from "@/types/booking.type";
import { useAppointmentListFilters } from "../hooks/useAppointmentListFilters";
import { useAdminDoctorOptions } from "../hooks/useAdminCatalogOptions";
import { visitDetailPath, type VisitNavState } from "../visitRoutes";
import { AppointmentFilterBar } from "./appointments/AppointmentFilterBar";
import { AppointmentBucketTabs } from "./appointments/AppointmentBucketTabs";
import { AppointmentsTable } from "./appointments/AppointmentsTable";
import { AppointmentDetailModal } from "./appointments/AppointmentDetailModal";
import { CancelAppointmentModal } from "./appointments/CancelAppointmentModal";
import { AdminRescheduleModal } from "./appointments/AdminRescheduleModal";

type ActiveModal = {
  kind: "detail" | "cancel" | "reschedule" | "reissue" | "print";
  row?: LichHenQuanTriResponse;
  id: number;
} | null;

export function AdminAppointmentsTab() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const filters = useAppointmentListFilters();
  const { listParams, countParams, dateRange } = filters;
  const [active, setActive] = useState<ActiveModal>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const viewExamDetail = (row: LichHenQuanTriResponse) =>
    navigate(visitDetailPath(row.idHoSoBenhNhan, row.id), {
      state: { from: location.pathname + location.search } satisfies VisitNavState,
    });

  const doctorsQuery = useAdminDoctorOptions();

  const specialtiesQuery = useQuery({
    queryKey: ["catalog", "all-specialties-dropdown"],
    queryFn: () =>
      specialtyService.getDanhSachChuyenKhoaQuanTri({ trang: 0, kichThuoc: 100 }),
  });

  const listQuery = useQuery({
    queryKey: ["booking", "admin-appointments", "list", listParams, dateRange],
    queryFn: () =>
      adminBookingService.getLichHenQuanTri({ ...listParams, ...dateRange }),
    enabled: !!dateRange,
    placeholderData: keepPreviousData,
  });

  // No status or page in the key: switching buckets or pages does not refetch the counts.
  const countsQuery = useQuery({
    queryKey: ["booking", "admin-appointments", "counts", countParams, dateRange],
    queryFn: () =>
      adminBookingService.demLichHenQuanTriTheoTrangThai({
        ...countParams,
        ...dateRange,
      }),
    enabled: !!dateRange,
    // Filter changes keep the bucket counts visible until the new ones arrive
    placeholderData: keepPreviousData,
  });

  const page = listQuery.data?.duLieu;
  const openRow = (kind: NonNullable<ActiveModal>["kind"]) =>
    (row: LichHenQuanTriResponse) => setActive({ kind, row, id: row.id });
  const close = () => setActive(null);

  const reissue = async (
    id: number,
    payload: Parameters<typeof adminBookingService.capLaiLienKetPhieuKham>[1],
  ) => {
    const res = await adminBookingService.capLaiLienKetPhieuKham(id, payload);
    if (res.thanhCong && res.duLieu) {
      return res.duLieu;
    }
    throw new Error(
      res.thongDiep || (vi ? "Không thể cấp lại liên kết" : "Failed to reissue link"),
    );
  };

  return (
    <div>
      <AppointmentFilterBar
        filters={filters}
        doctors={doctorsQuery.data?.duLieu ?? []}
        specialties={specialtiesQuery.data?.duLieu?.noiDung ?? []}
      />

      <AppointmentBucketTabs
        bucket={filters.bucket}
        counts={countsQuery.isError ? undefined : countsQuery.data?.duLieu}
        onChange={(bucket) =>
          filters.setFilter("status", bucket === "all" ? undefined : bucket)
        }
      />

      <AppointmentsTable
        rows={dateRange ? (page?.noiDung ?? []) : []}
        isLoading={!!dateRange && listQuery.isLoading}
        isError={listQuery.isError}
        onRetry={() => void listQuery.refetch()}
        hasActiveFilters={filters.hasActiveFilters}
        onResetFilters={filters.resetFilters}
        onOpenDetail={openRow("detail")}
        onCancel={openRow("cancel")}
        onReschedule={openRow("reschedule")}
        onReissue={openRow("reissue")}
        onPrintSlip={openRow("print")}
        onViewExamDetail={viewExamDetail}
      />

      {dateRange && page && (
        <Pagination
          currentPage={page.trang}
          totalPages={page.tongSoTrang}
          totalElements={page.tongSoPhanTu}
          pageSize={page.kichThuoc}
          onPageChange={filters.setPage}
        />
      )}

      {active?.kind === "detail" && (
        <AppointmentDetailModal
          appointmentId={active.id}
          onClose={close}
          onCancel={openRow("cancel")}
          onReschedule={openRow("reschedule")}
          onViewExamDetail={viewExamDetail}
        />
      )}

      {active?.kind === "cancel" && active.row && (
        <CancelAppointmentModal row={active.row} onClose={close} onDone={close} />
      )}

      {active?.kind === "reschedule" && active.row && (
        <AdminRescheduleModal row={active.row} onClose={close} onDone={close} />
      )}

      {(active?.kind === "reissue" || active?.kind === "print") && active.row && (
        <ReissueTicketModal
          isOpen
          appointmentId={active.row.id}
          appointmentCode={active.row.maTraCuu}
          patientName={active.row.benhNhan.hoTen}
          intent={active.kind === "print" ? "print" : "reissue"}
          onClose={close}
          onReissue={reissue}
        />
      )}
    </div>
  );
}
