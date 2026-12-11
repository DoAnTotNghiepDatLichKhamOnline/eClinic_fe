import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { doctorService } from "@/services/catalog";
import type { BacSiQuanTriResponse } from "@/types/catalog.type";

export interface AdminDoctorListFilters {
  tuKhoa?: string;
  /** Specialty id as the select holds it ("" = all). */
  idChuyenKhoa?: string;
  trangThai?: string;
}

const PAGE_SIZE = 100;

/**
 * Every doctor matching the filters, fetched page by page (100 a page) so the directory can
 * sort and page on the client. The key `["catalog","admin-doctors-all", …]` is what the profile,
 * add and work-status hooks invalidate. Shared by `useAdminDoctorList` and the admin prefetch.
 */
export const adminDoctorListQueryOptions = ({
  tuKhoa = "",
  idChuyenKhoa = "",
  trangThai = "",
}: AdminDoctorListFilters) =>
  queryOptions({
    queryKey: ["catalog", "admin-doctors-all", tuKhoa, idChuyenKhoa, trangThai],
    queryFn: async (): Promise<BacSiQuanTriResponse[]> => {
      const fetchPage = (trang: number) =>
        doctorService.getDanhSachBacSiQuanTri({
          tuKhoa: tuKhoa || undefined,
          idChuyenKhoa: idChuyenKhoa ? Number(idChuyenKhoa) : undefined,
          trangThai: trangThai
            ? (trangThai as "DANG_CONG_TAC" | "NGUNG_CONG_TAC")
            : undefined,
          trang,
          kichThuoc: PAGE_SIZE,
        });
      const first = (await fetchPage(0)).duLieu;
      if (!first) return [];
      const totalPages = first.tongSoTrang ?? 1;
      const rest = await Promise.all(
        Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => fetchPage(index + 1)),
      );
      return rest.reduce(
        (all, res) => all.concat(res.duLieu?.noiDung ?? []),
        [...(first.noiDung ?? [])],
      );
    },
  });

/** The directory list; keeps the previous rows while a new filter loads. */
export function useAdminDoctorList(filters: AdminDoctorListFilters, enabled: boolean) {
  return useQuery({
    ...adminDoctorListQueryOptions(filters),
    enabled,
    placeholderData: keepPreviousData,
  });
}
