import { useQuery, useQueryClient } from "@tanstack/react-query";
import { doctorService } from "@/services/catalog";
import type { ApiResponse, LoaiAnhBacSi } from "@/types/common.type";
import type {
  CapNhatHoSoBacSiRequest,
  HoSoBacSiQuanTriResponse,
  SuaBacSiRequest,
} from "@/types/catalog.type";

export const adminDoctorDetailKey = (doctorId: number) =>
  ["catalog", "admin-doctor-detail", doctorId] as const;

export const ensureOk =<T>(result: ApiResponse<T>) => {
  if (!result.thanhCong) throw new Error(result.thongDiep);
  return result;
};

/** The admin's view of one doctor's profile: the detail query and every write the profile modal makes. */
export function useAdminDoctorProfile(doctorId: number) {
  const client = useQueryClient();
  const detailKey = adminDoctorDetailKey(doctorId);

  const detailQuery = useQuery({
    queryKey: detailKey,
    queryFn: () => doctorService.getHoSoBacSiQuanTri(doctorId),
  });

  /** A save returns the whole profile: put it in the cache instead of refetching, and refresh the table. */
  const applySaved = async (result: ApiResponse<HoSoBacSiQuanTriResponse>) => {
    client.setQueryData(detailKey, result);
    await Promise.all([
      client.invalidateQueries({ queryKey: ["catalog", "admin-doctors-all"] }),
      // Name / specialty changes show in every doctor dropdown
      client.invalidateQueries({ queryKey: ["catalog", "admin-doctors"] }),
    ]);
    return result;
  };

  const invalidateDetail = () => client.invalidateQueries({ queryKey: detailKey });

  return {
    detailQuery,
    detail: detailQuery.data?.duLieu,

    /** Fetches the latest profile; resolves to undefined when the fetch fails. */
    refetchDetail: async () => (await detailQuery.refetch()).data?.duLieu,

    saveBasics: async (body: SuaBacSiRequest) =>
      applySaved(ensureOk(await doctorService.suaBacSi(doctorId, body))),

    saveProfile: async (body: CapNhatHoSoBacSiRequest) =>
      applySaved(ensureOk(await doctorService.capNhatHoSoBacSi(doctorId, body))),

    uploadPhoto: async (
      file: File,
      loai: LoaiAnhBacSi,
      chuThich?: string,
      chuThichEn?: string,
    ) => {
      const result = ensureOk(
        await doctorService.themAnhBacSi(doctorId, file, loai, chuThich, chuThichEn),
      );
      await invalidateDetail();
      return result;
    },

    reorderPhotos: async (idAnh: number[]) => {
      const result = ensureOk(await doctorService.sapXepAnhBacSi(doctorId, { idAnh }));
      await invalidateDetail();
      return result;
    },

    deletePhoto: async (idAnh: number) => {
      const result = ensureOk(await doctorService.xoaAnhBacSi(doctorId, idAnh));
      await invalidateDetail();
      return result;
    },
  };
}
