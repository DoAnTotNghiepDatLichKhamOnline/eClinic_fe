import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { adminBookingService as bookingService } from "@/services/booking";
import { clinicService, medicineService, specialtyService } from "@/services/catalog";
import { chuyenKhoaListQueryOptions } from "@/hooks/useCatalog";
import { taiKhoanQuanTriQueryOptions } from "@/hooks/useIdentity";
import { adminDoctorListQueryOptions } from "./doctors/hooks/useAdminDoctorList";
import {
  adminClinicOptionsQueryOptions,
  adminDoctorOptionsQueryOptions,
} from "./operations/hooks/useAdminCatalogOptions";
import { CATALOG_QUERY_KEYS } from "./operations/components/catalog/catalog.constants";
import type { AdminSection } from "./AdminSidebar";

/**
 * Key + fn of each admin section's first-paint queries, shared by the components that render them
 * and by the sidebar prefetch, so both hit the same cache entry. Observer options (`enabled`,
 * `placeholderData`, `refetchInterval`) stay at the call site: `prefetchQuery` ignores `enabled`.
 */

export const SHIFT_PAGE_SIZE = 10;
export const ACCOUNT_PAGE_SIZE = 10;

function currentDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** The schedule list's default window: today through today + 41 days. */
export function defaultShiftRange() {
  const through = new Date();
  through.setDate(through.getDate() + 41);
  return { from: currentDateKey(new Date()), through: currentDateKey(through) };
}

// Dashboard
export const adminSummaryQueryOptions = () =>
  queryOptions({
    queryKey: ["booking", "admin-summary"],
    queryFn: () => bookingService.getTongQuanQuanTri(),
  });

export const adminSpecialtiesCountQueryOptions = () =>
  queryOptions({
    queryKey: ["catalog", "admin-specialties-count"],
    queryFn: () => specialtyService.getDanhSachChuyenKhoaQuanTri({ trang: 0, kichThuoc: 1 }),
  });

export const adminClinicsCountQueryOptions = () =>
  queryOptions({
    queryKey: ["catalog", "admin-clinics-count"],
    queryFn: () => clinicService.getDanhSachPhongKhamQuanTri({ trang: 0, kichThuoc: 1 }),
  });

export const adminMedicinesCountQueryOptions = () =>
  queryOptions({
    queryKey: ["catalog", "admin-medicines-count"],
    queryFn: () => medicineService.getDanhSachThuocQuanTri({ trang: 0, kichThuoc: 1 }),
  });

// Schedule
export interface AdminShiftPageArgs {
  from: string;
  through: string;
  doctorId: number | undefined;
  clinicId: number | undefined;
  page: number;
}

/** One page from the server; the "booking","admin-shifts" prefix keeps the mutation invalidations working. */
export const adminShiftPageQueryOptions = ({
  from,
  through,
  doctorId,
  clinicId,
  page,
}: AdminShiftPageArgs) =>
  queryOptions({
    queryKey: ["booking", "admin-shifts", "page", from, through, doctorId, clinicId, page],
    queryFn: () =>
      bookingService.getLichLamViecQuanTriTheoTrang({
        tuNgay: from,
        denNgay: through,
        idBacSi: doctorId,
        idPhongKham: clinicId,
        trang: page,
        kichThuoc: SHIFT_PAGE_SIZE,
      }),
  });

export const adminPendingShiftRequestsCountQueryOptions = () =>
  queryOptions({
    queryKey: ["booking", "admin-shift-requests", "pending-count"],
    queryFn: () =>
      bookingService.getYeuCauDoiLichQuanTri({
        trangThai: "CHO_DUYET",
        trang: 0,
        kichThuoc: 1,
      }),
  });

export const adminRescheduleNeededQueryOptions = () =>
  queryOptions({
    queryKey: ["booking", "admin-reschedule-needed"],
    queryFn: () => bookingService.getLichHenCanDoiLich({ trang: 0, kichThuoc: 100 }),
  });

// Catalog
export const adminSpecialtiesPageQueryOptions = (search: string, page: number) =>
  queryOptions({
    queryKey: [...CATALOG_QUERY_KEYS.adminSpecialties, search, page],
    queryFn: () =>
      specialtyService.getDanhSachChuyenKhoaQuanTri({
        tuKhoa: search || undefined,
        trang: page,
        kichThuoc: 10,
      }),
  });

// Patients
/** Every patient matching the search, fetched 100 a page, so the tab can sort and page on the client. */
export const adminPatientsAllQueryOptions = (search: string) =>
  queryOptions({
    queryKey: ["booking", "admin-patients", "all", search],
    queryFn: async () => {
      const firstRes = await bookingService.getHoSoBenhNhanQuanTri({
        tuKhoa: search || undefined,
        trang: 0,
        kichThuoc: 100,
      });
      const firstPageData = firstRes.duLieu;
      if (!firstPageData) return [];

      let allPatients = [...(firstPageData.noiDung ?? [])];
      const totalPages = firstPageData.tongSoTrang ?? 1;

      if (totalPages > 1) {
        const remainingPromises = [];
        for (let p = 1; p < totalPages; p++) {
          remainingPromises.push(
            bookingService.getHoSoBenhNhanQuanTri({
              tuKhoa: search || undefined,
              trang: p,
              kichThuoc: 100,
            }),
          );
        }
        const remainingResults = await Promise.all(remainingPromises);
        for (const res of remainingResults) {
          if (res.duLieu?.noiDung) {
            allPatients = allPatients.concat(res.duLieu.noiDung);
          }
        }
      }
      return allPatients;
    },
  });

export const adminPatientVerificationQueryOptions = () =>
  queryOptions({
    queryKey: ["booking", "admin-patient-verification"],
    queryFn: () => bookingService.getHoSoChoXacMinhQuanTri({ trang: 0, kichThuoc: 100 }),
  });

export const adminPatientMergeRequestsQueryOptions = () =>
  queryOptions({
    queryKey: ["booking", "admin-patient-merge"],
    queryFn: () => bookingService.getYeuCauGopHoSoQuanTri({ trang: 0, kichThuoc: 100 }),
  });

/**
 * Warm a section's first-paint queries with its mount defaults (sidebar hover / focus). Fresh
 * entries are not refetched (default `staleTime`); errors are swallowed, the section retries on mount.
 */
export function prefetchAdminSection(client: QueryClient, section: AdminSection) {
  switch (section) {
    case "dashboard":
      void client.prefetchQuery(adminSummaryQueryOptions());
      void client.prefetchQuery(adminSpecialtiesCountQueryOptions());
      void client.prefetchQuery(adminClinicsCountQueryOptions());
      void client.prefetchQuery(adminMedicinesCountQueryOptions());
      break;
    case "schedule":
      void client.prefetchQuery(
        adminShiftPageQueryOptions({
          ...defaultShiftRange(),
          doctorId: undefined,
          clinicId: undefined,
          page: 0,
        }),
      );
      void client.prefetchQuery(adminDoctorOptionsQueryOptions());
      void client.prefetchQuery(adminClinicOptionsQueryOptions());
      void client.prefetchQuery(adminPendingShiftRequestsCountQueryOptions());
      void client.prefetchQuery(adminRescheduleNeededQueryOptions());
      break;
    case "catalog":
      void client.prefetchQuery(adminSpecialtiesPageQueryOptions("", 0));
      break;
    case "doctors":
      void client.prefetchQuery(adminDoctorListQueryOptions({}));
      void client.prefetchQuery(chuyenKhoaListQueryOptions({ kichThuoc: 100 }));
      break;
    case "patients":
      void client.prefetchQuery(adminPatientsAllQueryOptions(""));
      void client.prefetchQuery(adminPatientVerificationQueryOptions());
      void client.prefetchQuery(adminPatientMergeRequestsQueryOptions());
      break;
    case "accounts":
      void client.prefetchQuery(taiKhoanQuanTriQueryOptions({ trang: 0, kichThuoc: ACCOUNT_PAGE_SIZE }));
      break;
  }
}
