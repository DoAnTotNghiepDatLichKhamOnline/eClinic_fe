import { useEffect, useState } from "react";
import { patientBookingService } from "@/services/booking";
import { getApiErrorMessage } from "@/utils/apiError";

/**
 * Ảnh QR hồ sơ người bệnh theo token hồ sơ, dưới dạng object URL;
 * thu hồi URL cũ khi token đổi hoặc khi component gỡ ra.
 */
export function useRecordQrImage(maToken: string | null | undefined, vi: boolean) {
  const [qrUrl, setQrUrl] = useState("");
  const [qrCause, setQrCause] = useState<unknown>(null);

  useEffect(() => {
    setQrUrl("");
    setQrCause(null);
    if (!maToken) return;
    let isMounted = true;
    let objectUrl: string | null = null;
    void patientBookingService
      .getQrHoSoNguoiBenh(maToken)
      .then((blob) => {
        if (!isMounted) return;
        objectUrl = URL.createObjectURL(blob);
        setQrUrl(objectUrl);
      })
      .catch((err: unknown) => {
        if (isMounted) setQrCause(err ?? new Error());
      });
    return () => {
      isMounted = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [maToken]);

  return {
    qrUrl,
    qrError: qrCause
      ? getApiErrorMessage(
          qrCause,
          vi ? "Không thể tải mã QR hồ sơ người bệnh." : "Could not load the patient record QR code.",
        )
      : "",
  };
}
