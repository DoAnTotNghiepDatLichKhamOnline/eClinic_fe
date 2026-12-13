import { useCallback, useEffect, useState } from "react";
import { patientBookingService } from "@/services/booking";
import { getApiErrorMessage } from "@/utils/apiError";
import type {
  HoSoNguoiBenhResponse,
  HoSoNguoiBenhTomTatResponse,
} from "@/types/booking.type";
import { useRecordQrImage } from "./useRecordQrImage";

/**
 * Hồ sơ người bệnh công khai theo mã (BN…, token QR hồ sơ hoặc mã sổ khám cũ):
 * tải tóm tắt và ảnh QR, mở hồ sơ đầy đủ ngay khi người xem là chủ hồ sơ,
 * hoặc khi nhập đúng 4 số cuối của 1 SĐT của hồ sơ.
 */
export function usePatientRecord(ma: string, vi: boolean) {
  const [summary, setSummary] = useState<HoSoNguoiBenhTomTatResponse | null>(null);
  const [detail, setDetail] = useState<HoSoNguoiBenhResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadCause, setLoadCause] = useState<unknown>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyCause, setVerifyCause] = useState<unknown>(null);

  // Tóm tắt khi mã đổi; chủ hồ sơ mở luôn hồ sơ đầy đủ
  useEffect(() => {
    setSummary(null);
    setDetail(null);
    setLoadCause(null);
    setVerifyCause(null);
    if (!ma) {
      setLoading(false);
      return;
    }
    let isMounted = true;
    setLoading(true);
    void patientBookingService
      .getHoSoNguoiBenhTomTat(ma)
      .then(async (res) => {
        if (!res.thanhCong || !res.duLieu) throw new Error(res.thongDiep);
        if (!isMounted) return;
        setSummary(res.duLieu);
        if (res.duLieu.laChuHoSo) {
          const full = await patientBookingService.xemHoSoNguoiBenh(ma, {});
          if (!full.thanhCong || !full.duLieu) throw new Error(full.thongDiep);
          if (isMounted) setDetail(full.duLieu);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) setLoadCause(err ?? new Error());
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [ma]);

  // Ảnh QR theo token hồ sơ: cùng 1 ảnh dù mở bằng mã nào
  const { qrUrl, qrError } = useRecordQrImage(summary?.maToken, vi);

  const unlock = useCallback(
    async (bonSoCuoi: string) => {
      setVerifying(true);
      setVerifyCause(null);
      try {
        const res = await patientBookingService.xemHoSoNguoiBenh(ma, { bonSoCuoi });
        if (!res.thanhCong || !res.duLieu) throw new Error(res.thongDiep);
        setDetail(res.duLieu);
      } catch (err: unknown) {
        setVerifyCause(err ?? new Error());
      } finally {
        setVerifying(false);
      }
    },
    [ma],
  );

  const clearVerifyError = useCallback(() => setVerifyCause(null), []);

  return {
    summary,
    detail,
    qrUrl,
    qrError,
    loading,
    error: loadCause
      ? getApiErrorMessage(
          loadCause,
          vi ? "Không thể tải hồ sơ người bệnh." : "Could not load the patient record.",
        )
      : "",
    verifying,
    verifyError: verifyCause
      ? getApiErrorMessage(
          verifyCause,
          vi
            ? "Không thể xác minh thông tin. Vui lòng thử lại."
            : "Could not verify the information. Please try again.",
        )
      : "",
    unlock,
    clearVerifyError,
  };
}
