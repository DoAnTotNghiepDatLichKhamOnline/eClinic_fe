import { useQuery, useQueryClient } from "@tanstack/react-query";
import { doctorService } from "@/services/catalog/doctorService";
import { userProfileService } from "@/services/identity/userProfileService";
import type { CapNhatHoSoBacSiToiRequest } from "@/types/catalog.type";
import { ensureOk } from "@/features/admin/doctors/hooks/useAdminDoctorProfile";

export const DOCTOR_SELF_PROFILE_KEY = ["catalog", "doctor-self-profile"] as const;

/**
 * The logged-in doctor's account and full bilingual profile, and the profile save.
 * No public-catalog fallback: that response has no English fields and no `phienBanHoSo`,
 * so saving from it would wipe the English text.
 */
export function useDoctorSelfProfile() {
  const client = useQueryClient();

  const accountQuery = useQuery({
    queryKey: ["identity", "doctor-profile"],
    queryFn: () => userProfileService.getHoSoCaNhan(),
  });

  const profileQuery = useQuery({
    queryKey: DOCTOR_SELF_PROFILE_KEY,
    queryFn: async () => ensureOk(await doctorService.getHoSoBacSiToi()).duLieu ?? null,
  });

  return {
    account: accountQuery.data?.duLieu ?? null,
    profileQuery,
    profile: profileQuery.data ?? null,

    /** Fetches the latest profile; resolves to null when the fetch fails. */
    refetchProfile: async () => (await profileQuery.refetch()).data ?? null,

    saveProfile: async (body: CapNhatHoSoBacSiToiRequest) => {
      const result = ensureOk(await doctorService.capNhatHoSoBacSiToi(body));
      await client.invalidateQueries({ queryKey: DOCTOR_SELF_PROFILE_KEY });
      return result;
    },
  };
}
