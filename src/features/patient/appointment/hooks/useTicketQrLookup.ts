import { useEffect, useEffectEvent, useRef, useState, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useQrScanner, type QrCameraError } from "@/hooks/useQrScanner";
import { useLanguage } from "@/shared/context/LanguageContext";
import { parseLookupQr } from "../appointment.utils";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
/** `scanImage` downscales to 400 px by default; the retry keeps up to this many pixels on the longer side. */
const RETRY_MAX_SIDE = 1200;
const NO_QR_CODE_FOUND = "No QR code found";

export type TicketQrMessage = { tone: "error" | "info"; text: string };

const isImage = (file: File) => file.type.startsWith("image/");

// With BarcodeDetector (Android, macOS) the miss arrives as "Scanner error: No QR code found".
const isNoQrFound = (error: unknown) =>
  String(error instanceof Error ? error.message : error).includes(NO_QR_CODE_FOUND);

/** Decodes a QR image; on a miss, retries once at up to 1200 px for phone photos with a small code. */
async function scanQrImage(file: File) {
  const { default: QrScanner } = await import("qr-scanner");
  try {
    const result = await QrScanner.scanImage(file, { returnDetailedScanResult: true });
    return result.data;
  } catch (error) {
    if (!isNoQrFound(error)) throw error;
    const bitmap = await createImageBitmap(file);
    try {
      const { width, height } = bitmap;
      const longerSide = Math.max(width, height);
      if (longerSide <= QrScanner.DEFAULT_CANVAS_SIZE) throw error;
      const scale = Math.min(1, RETRY_MAX_SIDE / longerSide);
      const result = await QrScanner.scanImage(bitmap, {
        scanRegion: {
          x: 0,
          y: 0,
          width,
          height,
          downScaledWidth: Math.round(width * scale),
          downScaledHeight: Math.round(height * scale),
        },
        returnDetailedScanResult: true,
      });
      return result.data;
    } finally {
      bitmap.close();
    }
  }
}

/**
 * QR lookup on "Lịch khám của tôi": camera, file picker, drag and drop, and page-wide image paste.
 * A ticket or record QR opens that page inside the app; an ECL code is handed to `onBookingCode`.
 */
export function useTicketQrLookup({ onBookingCode }: { onBookingCode: (code: string) => void }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [message, setMessage] = useState<TicketQrMessage | null>(null);

  const showError = (text: string) => setMessage({ tone: "error", text });
  const imageOnlyError = () =>
    showError(t({ en: "Only image files (PNG, JPG…) are accepted.", vi: "Chỉ nhận tệp ảnh (PNG, JPG…)." }));

  const handleText = (text: string) => {
    const target = parseLookupQr(text);
    switch (target.kind) {
      case "ticket":
        navigate(`/phieu-kham/${encodeURIComponent(target.token)}`);
        return;
      case "record":
        navigate(target.path);
        return;
      case "booking-code":
        onBookingCode(target.code);
        setMessage({
          tone: "info",
          text: t({
            en: "Filled in {code} above. Enter the last 4 phone digits to open the ticket.",
            vi: "Đã điền mã {code} vào ô Mã tra cứu ở trên. Nhập 4 số cuối SĐT để mở phiếu khám.",
          }).replace("{code}", target.code),
        });
        return;
      default:
        showError(
          t({
            en: "This QR code is not an eClinic appointment ticket. Use the QR code on your ticket or confirmation email.",
            vi: "Mã QR này không phải phiếu khám eClinic. Hãy dùng mã QR in trên phiếu khám hoặc trong email xác nhận.",
          }),
        );
    }
  };

  const cameraErrors: Record<QrCameraError, { en: string; vi: string }> = {
    blocked: {
      en: "Could not open the camera. Allow camera access in your browser, or upload a QR image instead.",
      vi: "Không mở được camera. Hãy cho phép trình duyệt dùng camera, hoặc tải ảnh mã QR lên.",
    },
    "no-camera": {
      en: "No camera found on this device. Upload a QR image instead.",
      vi: "Không tìm thấy camera trên thiết bị này. Hãy tải ảnh mã QR lên.",
    },
    unsupported: {
      en: "The browser only allows the camera on HTTPS pages. Upload a QR image instead.",
      vi: "Trình duyệt chỉ cho dùng camera trên trang HTTPS. Hãy tải ảnh mã QR lên.",
    },
  };

  useQrScanner({
    isOpen: isCameraOpen,
    videoRef,
    onScan: (text) => {
      setIsCameraOpen(false);
      handleText(text);
    },
    onError: (reason) => {
      setIsCameraOpen(false);
      showError(t(cameraErrors[reason]));
    },
  });

  const decodeFile = async (file: File) => {
    if (isDecoding) return;
    if (!isImage(file)) {
      imageOnlyError();
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showError(t({ en: "The image is too large (10 MB max).", vi: "Ảnh quá lớn (tối đa 10 MB)." }));
      return;
    }

    setIsCameraOpen(false);
    setMessage(null);
    setIsDecoding(true);
    try {
      handleText(await scanQrImage(file));
    } catch (error) {
      showError(
        isNoQrFound(error)
          ? t({
              en: "No QR code found in this image. Try a sharp, straight, well-lit photo.",
              vi: "Không tìm thấy mã QR trong ảnh. Hãy chọn ảnh rõ nét, chụp thẳng và đủ sáng.",
            })
          : t({
              en: "Could not read this image. Try another PNG or JPG.",
              vi: "Không đọc được ảnh này. Hãy thử ảnh PNG hoặc JPG khác.",
            }),
      );
    } finally {
      setIsDecoding(false);
    }
  };

  const onDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    if (event.dataTransfer.types.includes("Files")) setIsDragging(true);
  };

  const dropZoneProps = {
    onDragEnter: onDragOver,
    onDragOver,
    onDragLeave: (event: DragEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      setIsDragging(false);
      const file = Array.from(event.dataTransfer.files).find(isImage);
      if (file) void decodeFile(file);
      else imageOnlyError();
    },
  };

  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    const file = Array.from(event.clipboardData?.files ?? []).find(isImage);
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
    openCamera: () => {
      setMessage(null);
      setIsCameraOpen(true);
    },
    closeCamera: () => setIsCameraOpen(false),
    isDecoding,
    isDragging,
    dropZoneProps,
    message,
    decodeFile,
  };
}
