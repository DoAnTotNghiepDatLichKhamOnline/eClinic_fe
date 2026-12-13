import { normalizeName } from "@/features/patient/appointment/appointment.utils";
import type { LichHenCuaToiResponse } from "@/types/booking.type";

/**
 * Lịch hẹn khớp từ khoá tìm kiếm (mã phiếu khám, mã lượt khám, bệnh nhân, bác sĩ, chuyên khoa),
 * không xét dấu và hoa/thường. Từ khoá rỗng khớp mọi lịch hẹn.
 */
export function matchesAppointmentSearch(
  appointment: LichHenCuaToiResponse,
  query: string,
): boolean {
  const normalizedQuery = normalizeName(query);
  if (!normalizedQuery) return true;

  return [
    appointment.maTraCuu,
    appointment.maLuotKham,
    appointment.hoTenBenhNhan,
    appointment.bacSi?.hoTen,
    appointment.tenChuyenKhoa,
  ].some((value) => normalizeName(value).includes(normalizedQuery));
}
