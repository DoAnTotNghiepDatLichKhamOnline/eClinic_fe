import { useQuery } from "@tanstack/react-query";
import { doctorBookingService } from "@/services/booking";

/**
 * Hồ sơ người bệnh đầy đủ (như /ho-so/:ma) của bệnh nhân trong lịch hẹn của chính bác sĩ.
 * Tải ngay khi mở trang khám để banner biết người bệnh đã có lượt khám hoàn thành hay chưa.
 */
export function useDoctorPatientRecord(idLichHen: number) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["consultation", "patient-record", idLichHen],
    queryFn: async () => {
      const res = await doctorBookingService.getHoSoNguoiBenhCuaLichHen(idLichHen);
      if (!res.thanhCong || !res.duLieu) throw new Error(res.thongDiep);
      return res.duLieu;
    },
    staleTime: 60_000,
  });

  return { data, isLoading, error, refetch };
}
