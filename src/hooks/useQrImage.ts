import { useEffect, useState } from "react";
import { patientBookingService } from "@/services/booking";
import { getApiErrorMessage } from "@/utils/apiError";

export interface QrImageSource {
  kind: "phieu-kham" | "so-kham";
  code: string;
}

const QR_SIZE = 400;

/**
 * Ticket or medical-book QR from the backend, as an object URL. Loading it
 * through axios hits the configured API (the dev proxy may point elsewhere),
 * and a blob URL also works inside the print iframe. The old URL is revoked
 * when the source changes or the component unmounts.
 */
export function useQrImage(source: QrImageSource | null, vi: boolean) {
  const kind = source?.kind;
  const code = source?.code;
  const [qrUrl, setQrUrl] = useState("");
  const [qrCause, setQrCause] = useState<unknown>(null);

  useEffect(() => {
    setQrUrl("");
    setQrCause(null);
    if (!kind || !code) return;
    let isMounted = true;
    let objectUrl: string | null = null;
    const request =
      kind === "so-kham"
        ? patientBookingService.getQrSoKham(code, false, QR_SIZE)
        : patientBookingService.getQrPhieuKham(code, false, QR_SIZE);
    void request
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
  }, [kind, code]);

  return {
    qrUrl,
    qrError: qrCause
      ? getApiErrorMessage(qrCause, vi ? "Không thể tải mã QR." : "Could not load the QR code.")
      : "",
  };
}
