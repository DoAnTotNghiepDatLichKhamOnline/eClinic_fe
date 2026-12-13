import { Alert, Button, Modal } from "antd";
import { Camera, ImageUp, Loader2, RotateCcw, ScanLine } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { CccdQrData } from "@/utils/cccdQr";
import type { CccdScanTarget } from "../cccdScan.utils";
import { useCccdQrScan } from "../hooks/useCccdQrScan";
import { CccdScanPreview, type CccdFormValues } from "./CccdScanPreview";

interface CccdScanModalProps {
  open: boolean;
  current: CccdFormValues;
  target: CccdScanTarget;
  onApply: (data: CccdQrData) => void;
  onClose: () => void;
}

/** Cửa sổ quét mã QR trên CCCD; phần thân chỉ tồn tại khi mở nên camera và trình nghe dán ảnh tắt khi đóng. */
export function CccdScanModal({ open, current, target, onApply, onClose }: CccdScanModalProps) {
  const { lang } = useLanguage();

  return (
    <Modal
      open={open}
      onCancel={onClose}
      centered
      destroyOnHidden
      width={560}
      title={
        <span className="flex items-center gap-2 text-base font-bold text-slate-900">
          <ScanLine className="h-5 w-5 shrink-0 text-teal-600" aria-hidden />
          {target.guardianMode
            ? lang === "vi"
              ? "Quét CCCD người giám hộ"
              : "Scan the guardian's ID card"
            : lang === "vi"
              ? "Quét mã QR trên CCCD"
              : "Scan the ID card QR code"}
        </span>
      }
      footer={null}
    >
      <CccdScanBody current={current} target={target} onApply={onApply} onClose={onClose} />
    </Modal>
  );
}

function CccdScanBody({ current, target, onApply, onClose }: Omit<CccdScanModalProps, "open">) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { videoRef, fileInputRef, isCameraOpen, isDecoding, message, result, decodeFile, rescan } =
    useCccdQrScan();

  const footer = result ? (
    <>
      <Button icon={<RotateCcw className="h-3.5 w-3.5" aria-hidden />} onClick={rescan}>
        {vi ? "Quét lại" : "Scan again"}
      </Button>
      <Button onClick={onClose}>{vi ? "Hủy" : "Cancel"}</Button>
      <Button
        type="primary"
        onClick={() => {
          onApply(result);
          onClose();
        }}
      >
        {vi ? "Áp dụng" : "Apply"}
      </Button>
    </>
  ) : (
    <Button onClick={onClose}>{vi ? "Đóng" : "Close"}</Button>
  );

  return (
    <div className="space-y-3">
      {result ? (
        <CccdScanPreview scanned={result} current={current} target={target} />
      ) : (
        <>
          {isCameraOpen && (
            <div className="relative overflow-hidden rounded-lg border-2 border-teal-500 bg-black shadow-sm">
              <video ref={videoRef} playsInline muted className="h-64 w-full object-cover" />
              <div className="pointer-events-none absolute inset-0 m-6 animate-pulse rounded-lg border-2 border-dashed border-teal-300" />
            </div>
          )}

          <p className="text-xs leading-relaxed text-slate-600">
            {vi
              ? "Đưa mã QR (góc trên bên phải mặt trước thẻ) vào khung, cách camera 10–15 cm, đủ sáng. Webcam không lấy nét được? Chụp mặt trước thẻ bằng điện thoại rồi chọn ảnh hoặc dán (Ctrl+V)."
              : "Hold the QR code (top-right corner of the card's front) in the frame, 10–15 cm from the camera, in good light. Webcam cannot focus? Photograph the card's front with a phone, then choose the image or paste it (Ctrl+V)."}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              icon={
                isDecoding ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                ) : (
                  <ImageUp className="h-3.5 w-3.5" aria-hidden />
                )
              }
              disabled={isDecoding}
              onClick={() => fileInputRef.current?.click()}
            >
              {isDecoding ? (vi ? "Đang đọc…" : "Reading…") : vi ? "Chọn ảnh" : "Choose image"}
            </Button>
            {!isCameraOpen && (
              <Button
                icon={<Camera className="h-3.5 w-3.5" aria-hidden />}
                disabled={isDecoding}
                onClick={rescan}
              >
                {message ? (vi ? "Quét lại" : "Scan again") : vi ? "Bật camera" : "Turn on camera"}
              </Button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void decodeFile(file);
              }}
            />
          </div>
        </>
      )}

      {message && <Alert type={message.tone} showIcon title={message.text} />}

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">{footer}</div>
    </div>
  );
}
