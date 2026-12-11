import { useQueryClient } from "@tanstack/react-query";
import { doctorService } from "@/services/catalog";
import { ensureOk } from "./useAdminDoctorProfile";

/**
 * "Ngừng công tác" and "Công tác lại". Both refresh the list and the profile even when they fail: a 503 on
 * deactivation means the doctor is already inactive and only part of the run is left.
 */
export function useDoctorWorkStatus() {
  const client = useQueryClient();

  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["catalog", "admin-doctors-all"] }),
      client.invalidateQueries({ queryKey: ["catalog", "admin-doctors"] }),
      client.invalidateQueries({ queryKey: ["catalog", "admin-doctor-detail"] }),
    ]);
  };

  return {
    /** What a deactivation would cancel now: upcoming shifts and the appointments on them. */
    loadImpact: async (id: number) => {
      const result = ensureOk(await doctorService.getAnhHuongNgungCongTac(id));
      if (!result.duLieu) throw new Error(result.thongDiep);
      return result.duLieu;
    },

    deactivate: async (id: number, lyDo: string) => {
      try {
        return ensureOk(await doctorService.ngungCongTacBacSi(id, { lyDo }));
      } finally {
        await refresh();
      }
    },

    reactivate: async (id: number) => {
      try {
        return ensureOk(await doctorService.congTacLaiBacSi(id));
      } finally {
        await refresh();
      }
    },
  };
}
