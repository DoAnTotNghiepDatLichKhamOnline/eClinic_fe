import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { doctorService } from "@/services/catalog/doctorService";
import { fromHoSoKham, type PrintVisitData } from "@/shared/components/print/visit/printVisitData";
import type { HoSoKhamResponse } from "@/types/consultation.type";

/**
 * Print data for the doctor's own chart, from the saved result only (never the form).
 * The chart carries no doctor, so the name and specialty come from the logged-in
 * doctor's profile; if that fails, the name prints blank for handwriting.
 */
export function useDoctorVisitPrintData(hoSoKham: HoSoKhamResponse | null | undefined): {
  data: PrintVisitData | null;
  isLoading: boolean;
} {
  // Same key and queryFn as DoctorScheduleSection, so the cached shape matches.
  const profileQuery = useQuery({
    queryKey: ["catalog", "doctor-self-profile"],
    queryFn: async () => {
      const response = await doctorService.getHoSoBacSiToi();
      if (!response.thanhCong || !response.duLieu) {
        throw new Error(response.thongDiep || "Unable to load doctor profile.");
      }
      return response.duLieu;
    },
    staleTime: 5 * 60_000,
  });
  const profile = profileQuery.data;

  const data = useMemo(
    () => (hoSoKham?.ketQua ? fromHoSoKham(hoSoKham, profile ?? null) : null),
    [hoSoKham, profile],
  );

  return { data, isLoading: profileQuery.isLoading };
}
