import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useQrScanner, type QrCameraError } from "@/hooks/useQrScanner";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { Bilingual } from "@/types/i18n";
import { parseCccdQr, type CccdQrData } from "@/utils/cccdQr";
import {
  MAX_QR_IMAGE_BYTES,
  isImageFile,
  isNoQrFound,
  scanQrImage,
} from "@/utils/qrImageScan";

export type CccdScanMessage = { tone: "error" | "info"; text: string };

/** Khung quét camera lớn hơn mặc định 400 px: mã QR trên CCCD dày, webcam lấy nét kém. */
const CAMERA_SCAN_REGION = 800;
/** Ảnh chụp cả mặt thẻ: mã QR chỉ chiếm một góc nhỏ nên thử lại ở độ phân giải cao hơn. */
const IMAGE_RETRY_MAX_SIDE = 2000;

const PARSE_ERRORS: Record<"not-cccd" | "unreadable", Bilingual> = {
  "not-cccd": {
    en: "This is not the QR code on a national ID card. Scan the QR code in the top-right corner of the card's front.",
    vi: "Mã QR này không phải mã QR trên thẻ CCCD. Hãy quét mã QR ở góc trên bên phải mặt trước thẻ.",
  },
  unreadable: {
    en: "The QR code was read, but it does not hold complete ID card details. Scan again or enter them by hand.",
    vi: "Đọc được mã QR nhưng không nhận ra đủ thông tin CCCD. Hãy quét lại hoặc nhập tay.",
  },
};

const CAMERA_ERRORS: Record<QrCameraError, Bilingual> = {
  blocked: {
    en: "Could not open the camera. Allow camera access in the browser, or use \"Choose image\" / paste a photo of the card (Ctrl+V).",
    vi: "Không mở được camera. Hãy cho phép trình duyệt dùng camera, hoặc bấm \"Chọn ảnh\" / dán ảnh chụp thẻ (Ctrl+V).",
  },
  "no-camera": {
    en: "No camera found on this device. Use \"Choose image\" or paste a photo of the card (Ctrl+V).",
    vi: "Không tìm thấy camera trên thiết bị này. Hãy bấm \"Chọn ảnh\" hoặc dán ảnh chụp thẻ (Ctrl+V).",
  },
  unsupported: {
    en: "The browser only allows the camera on HTTPS pages. Use \"Choose image\" or paste a photo of the card (Ctrl+V).",
    vi: "Trình duyệt chỉ cho dùng camera trên trang HTTPS. Hãy bấm \"Chọn ảnh\" hoặc dán ảnh chụp thẻ (Ctrl+V).",
  },
};

/**
 * Quét mã QR trên thẻ CCCD bằng camera, ảnh chọn từ máy hoặc ảnh dán (Ctrl+V).
 * Chỉ giải mã trong trình duyệt: nội dung QR không gửi đi, không ghi log, không lưu.
 * Camera bật ngay khi hook được gắn (cửa sổ quét mở) và tắt khi có kết quả, lỗi hoặc gỡ.
 */
export function useCccdQrScan() {
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(true);
  const [isDecoding, setIsDecoding] = useState(false);
  const [message, setMessage] = useState<CccdScanMessage | null>(null);
  const [result, setResult] = useState<CccdQrData | null>(null);

  const showError = (copy: Bilingual) => setMessage({ tone: "error", text: t(copy) });

  const handleText = (text: string) => {
    const parsed = parseCccdQr(text);
    if (parsed.ok) {
      setMessage(null);
      setResult(parsed.data);
      return;
    }
    showError(PARSE_ERRORS[parsed.reason]);
  };

  useQrScanner({
    isOpen: isCameraOpen,
    videoRef,
    scanRegionSize: CAMERA_SCAN_REGION,
    onScan: (text) => {
      // Quét lỗi thì để camera tắt cho thông báo còn hiện; bác sĩ bấm "Quét lại"
      setIsCameraOpen(false);
      handleText(text);
    },
    onError: (reason) => {
      setIsCameraOpen(false);
      showError(CAMERA_ERRORS[reason]);
    },
  });

  const decodeFile = async (file: File) => {
    if (isDecoding) return;
    if (!isImageFile(file)) {
      showError({ en: "Only image files (PNG, JPG…) are accepted.", vi: "Chỉ nhận tệp ảnh (PNG, JPG…)." });
      return;
    }
    if (file.size > MAX_QR_IMAGE_BYTES) {
      showError({ en: "The image is too large (10 MB max).", vi: "Ảnh quá lớn (tối đa 10 MB)." });
      return;
    }

    setIsCameraOpen(false);
    setMessage(null);
    setResult(null);
    setIsDecoding(true);
    try {
      handleText(await scanQrImage(file, { retryMaxSide: IMAGE_RETRY_MAX_SIDE }));
    } catch (error) {
      showError(
        isNoQrFound(error)
          ? {
              en: "No QR code found in this image. Try a sharp, straight, well-lit photo of the card's front.",
              vi: "Không tìm thấy mã QR trong ảnh. Hãy chọn ảnh mặt trước thẻ rõ nét, chụp thẳng và đủ sáng.",
            }
          : {
              en: "Could not read this image. Try another PNG or JPG.",
              vi: "Không đọc được ảnh này. Hãy thử ảnh PNG hoặc JPG khác.",
            },
      );
    } finally {
      setIsDecoding(false);
    }
  };

  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    const file = Array.from(event.clipboardData?.files ?? []).find(isImageFile);
    if (!file) return;
    event.preventDefault();
    void decodeFile(file);
  });

  useEffect(() => {
    const listener = (event: ClipboardEvent) => onPaste(event);
    window.addEventListener("paste", listener);
    return () => window.removeEventListener("paste", listener);
  }, []);

  return {
    videoRef,
    fileInputRef,
    isCameraOpen,
    isDecoding,
    message,
    result,
    decodeFile,
    rescan: () => {
      setResult(null);
      setMessage(null);
      setIsCameraOpen(true);
    },
  };
}
