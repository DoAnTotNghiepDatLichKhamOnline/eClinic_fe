import { Camera, ImageUp, Loader2, QrCode, X } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { useTicketQrLookup } from "../hooks/useTicketQrLookup";
import styles from "../MyAppointmentsPage.module.css";

interface TicketQrLookupCardProps {
  /** An ECL-… booking code was scanned: prefill the booking-code card. */
  onBookingCode: (code: string) => void;
}

/** Opens a ticket or record from its QR code: image upload, drag and drop, paste, or camera. */
export function TicketQrLookupCard({ onBookingCode }: TicketQrLookupCardProps) {
  const { t } = useLanguage();
  const {
    videoRef,
    fileInputRef,
    isCameraOpen,
    openCamera,
    closeCamera,
    isDecoding,
    isDragging,
    dropZoneProps,
    message,
    decodeFile,
  } = useTicketQrLookup({ onBookingCode });

  return (
    <section className={`${styles.card} ${styles.cardWide}`}>
      <h2 className={styles.cardTitle}>
        <QrCode size={19} aria-hidden="true" />
        {t({ en: "Have the QR code from your ticket?", vi: "Có mã QR trên phiếu khám?" })}
      </h2>
      <p className={styles.cardDescription}>
        {t({
          en: "Scan or upload the QR code from your ticket or confirmation email to open it right away, with no code to type.",
          vi: "Quét hoặc tải ảnh mã QR in trên phiếu khám / email xác nhận để mở phiếu ngay, không cần nhập mã.",
        })}
      </p>

      {isCameraOpen ? (
        <div className={styles.qrCamera}>
          <div className={styles.qrVideoFrame}>
            <video ref={videoRef} playsInline muted />
            <span className={styles.qrGuide} aria-hidden="true" />
          </div>
          <p className={styles.hint}>
            {t({
              en: "Hold the QR code inside the frame. Your browser may ask for camera permission.",
              vi: "Đưa mã QR vào giữa khung hình. Trình duyệt có thể hỏi quyền dùng camera.",
            })}
          </p>
          <button type="button" className={styles.secondaryButton} onClick={closeCamera}>
            <X size={17} aria-hidden="true" />
            {t({ en: "Close camera", vi: "Tắt camera" })}
          </button>
        </div>
      ) : (
        <div className={styles.qrActions}>
          {/* Drag and drop has no keyboard equivalent, so the drop zone is itself the file-picker button. */}
          <button
            type="button"
            className={styles.qrDropzone}
            data-dragging={isDragging || undefined}
            aria-busy={isDecoding}
            aria-disabled={isDecoding}
            onClick={() => {
              if (!isDecoding) fileInputRef.current?.click();
            }}
            {...dropZoneProps}
          >
            {isDecoding ? (
              <Loader2 size={24} className="animate-spin" aria-hidden="true" />
            ) : (
              <ImageUp size={24} aria-hidden="true" />
            )}
            <strong>
              {isDecoding
                ? t({ en: "Reading the QR code...", vi: "Đang đọc mã QR..." })
                : t({ en: "Choose a QR image", vi: "Chọn ảnh mã QR" })}
            </strong>
            <span className={styles.qrDropHint}>
              {t({
                en: "or drag and drop, or paste (Ctrl+V) an image here",
                vi: "hoặc kéo thả, dán (Ctrl+V) ảnh vào đây",
              })}
            </span>
          </button>
          <button type="button" className={styles.secondaryButton} onClick={openCamera}>
            <Camera size={17} aria-hidden="true" />
            {t({ en: "Scan with camera", vi: "Quét bằng camera" })}
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void decodeFile(file);
          event.target.value = "";
        }}
      />

      {message && (
        <p
          className={`${styles.message} ${message.tone === "error" ? styles.error : styles.success}`}
          role={message.tone === "error" ? "alert" : "status"}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
