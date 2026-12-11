import { useQueryClient } from "@tanstack/react-query";
import { doctorService } from "@/services/catalog";
import type { ThemBacSiRequest } from "@/types/catalog.type";
import { adminDoctorDetailKey, ensureOk } from "./useAdminDoctorProfile";

/** Creates a doctor's login and full profile in one request, then primes the detail cache and refreshes the list. */
export function useCreateDoctor() {
  const client = useQueryClient();

  return {
    createDoctor: async (body: ThemBacSiRequest) => {
      const result = ensureOk(await doctorService.themBacSi(body));
      const created = result.duLieu;
      // The response is the whole profile: "Add photos" opens it without another fetch.
      if (created) client.setQueryData(adminDoctorDetailKey(created.id), result);
      await Promise.all([
        client.invalidateQueries({ queryKey: ["catalog", "admin-doctors-all"] }),
        client.invalidateQueries({ queryKey: ["catalog", "admin-doctors"] }),
      ]);
      return result;
    },
  };
}
