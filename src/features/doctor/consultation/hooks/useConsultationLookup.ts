import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { useLanguage } from "@/shared/context/LanguageContext";
import { notifyAuth } from "@/utils/authNotification";
import { consultationService } from "@/services/consultationService";
import { patientBookingService, doctorBookingService } from "@/services/booking";
import type { PhieuKhamResponse } from "@/types/booking.type";
import type { LichHenTrongNgayItem } from "@/types/consultation.type";

/** Phiếu khám quét được nhưng thuộc bác sĩ khác, kèm lịch hẹn của tôi với cùng bệnh nhân (nếu có). */
export interface OtherDoctorTicket {
  ticket: PhieuKhamResponse;
  myAppointment: LichHenTrongNgayItem | null;
}

/** Máy quét QR trả cả link phiếu khám: lấy mã ở cuối đường dẫn hoặc tham số `ticket=`. */
const normalizeCode = (code: string) => {
  const cleanCode = code.trim();
  if (cleanCode.includes("/phieu-kham/")) {
    return cleanCode.split("/phieu-kham/").pop()?.split(/[?#]/)[0] || cleanCode;
  }
  if (cleanCode.includes("ticket=")) {
    return new URLSearchParams(cleanCode.split("?")[1] || "").get("ticket") || cleanCode;
  }
  return cleanCode;
};

/** Lịch hẹn của tôi với bệnh nhân của phiếu; mọi lỗi coi như không có, để modal không bao giờ bị chặn. */
const findMyAppointment = async (maPhieuKham: string) => {
  try {
    const res = await doctorBookingService.traCuuLichHenCungBenhNhan(maPhieuKham);
    return res?.thanhCong && res.duLieu ? res.duLieu : null;
  } catch {
    return null;
  }
};

/**
 * Mở nhanh hồ sơ khám theo mã / QR. Mã của bác sĩ khác (tra cứu của bác sĩ trả 404) mà là phiếu khám công khai
 * thì không báo lỗi: trả về `otherDoctorTicket` để trang hiện modal thông tin.
 */
export function useConsultationLookup() {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [otherDoctorTicket, setOtherDoctorTicket] = useState<OtherDoctorTicket | null>(null);

  const handleSearchCode = useCallback(
    async (code: string): Promise<boolean> => {
      const cleanCode = normalizeCode(code);
      if (!cleanCode) return false;

      setIsSearching(true);
      setSearchError(null);
      try {
        // 1. Tra cứu hồ sơ trong lịch của bác sĩ đang đăng nhập
        const res = await consultationService.traCuuHoSoKham(cleanCode);
        if (res?.thanhCong && res?.duLieu?.lichHen?.id) {
          navigate(`/doctor/consultation/${res.duLieu.lichHen.id}`);
          return true;
        }
        throw new Error(res?.thongDiep || "Không tìm thấy hồ sơ trong ca trực");
      } catch (primaryErr: unknown) {
        // 2. Chỉ khi không tìm thấy (404): có thể là phiếu khám của bác sĩ khác
        if (isAxiosError(primaryErr) && primaryErr.response?.status === 404) {
          try {
            const fallbackRes = await patientBookingService.traCuuPhieuKham(cleanCode);
            if (fallbackRes?.thanhCong && fallbackRes?.duLieu) {
              const myAppointment = await findMyAppointment(cleanCode);
              setOtherDoctorTicket({ ticket: fallbackRes.duLieu, myAppointment });
              return false;
            }
          } catch {
            // Không phải phiếu khám: báo lỗi của lần tra cứu đầu bên dưới
          }
        }

        const msg =
          (primaryErr as { response?: { data?: { thongDiep?: string } } }).response?.data
            ?.thongDiep ||
          (primaryErr instanceof Error ? primaryErr.message : "Không tìm thấy hồ sơ khám");
        setSearchError(msg);
        notifyAuth("error", lang === "vi" ? "Lỗi tra cứu" : "Lookup error", msg);
        return false;
      } finally {
        setIsSearching(false);
      }
    },
    [lang, navigate],
  );

  return {
    handleSearchCode,
    isSearching,
    searchError,
    clearSearchError: () => setSearchError(null),
    otherDoctorTicket,
    closeOtherDoctorTicket: () => setOtherDoctorTicket(null),
  };
}
