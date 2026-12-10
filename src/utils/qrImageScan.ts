export const MAX_QR_IMAGE_BYTES = 10 * 1024 * 1024;
const NO_QR_CODE_FOUND = "No QR code found";

export const isImageFile = (file: File) => file.type.startsWith("image/");

// With BarcodeDetector (Android, macOS) the miss arrives as "Scanner error: No QR code found".
export const isNoQrFound = (error: unknown) =>
  String(error instanceof Error ? error.message : error).includes(NO_QR_CODE_FOUND);

/**
 * Decodes a QR image. `scanImage` downscales to 400 px by default; on a miss it retries once
 * keeping up to `retryMaxSide` px on the longer side, for phone photos where the code is small.
 */
export async function scanQrImage(file: File, { retryMaxSide = 1200 }: { retryMaxSide?: number } = {}) {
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
      const scale = Math.min(1, retryMaxSide / longerSide);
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
