import { useEffect, useEffectEvent, type RefObject } from "react";
import type QrScanner from "qr-scanner";

/** Why the camera could not start: no HTTPS / API, no camera device, or permission blocked. */
export type QrCameraError = "unsupported" | "no-camera" | "blocked";

interface UseQrScannerOptions {
  isOpen: boolean;
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Raw decoded text; fires once per opening, after the scanner has stopped. */
  onScan: (text: string) => void;
  onError: (reason: QrCameraError) => void;
  /**
   * Max side in px of the scanned frame. qr-scanner scans a centred square of 2/3 the shorter video
   * side, downscaled to 400 px; a larger value keeps dense codes (e.g. a CCCD) readable. Unset = default.
   */
  scanRegionSize?: number;
}

/**
 * Live camera QR scanning into `videoRef` while `isOpen`. `qr-scanner` is imported lazily,
 * and the camera is released when `isOpen` turns false or the component unmounts.
 * `scanRegionSize` raises the scan canvas above qr-scanner's 400 px default for dense codes.
 */
export function useQrScanner({ isOpen, videoRef, onScan, onError, scanRegionSize }: UseQrScannerOptions) {
  const emitScan = useEffectEvent(onScan);
  const emitError = useEffectEvent(onError);

  useEffect(() => {
    if (!isOpen || !videoRef.current) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      emitError("unsupported");
      return;
    }

    let scanner: QrScanner | undefined;
    let disposed = false;
    let handled = false;

    void import("qr-scanner")
      .then(async ({ default: QrScannerClass }) => {
        if (disposed || !videoRef.current) return;
        scanner = new QrScannerClass(
          videoRef.current,
          (result) => {
            if (handled) return;
            handled = true;
            scanner?.stop();
            emitScan(result.data);
          },
          {
            preferredCamera: "environment",
            returnDetailedScanResult: true,
            calculateScanRegion: scanRegionSize
              ? (video) => {
                  const size = Math.round((2 / 3) * Math.min(video.videoWidth, video.videoHeight));
                  const downScaled = Math.min(size, scanRegionSize);
                  return {
                    x: Math.round((video.videoWidth - size) / 2),
                    y: Math.round((video.videoHeight - size) / 2),
                    width: size,
                    height: size,
                    downScaledWidth: downScaled,
                    downScaledHeight: downScaled,
                  };
                }
              : undefined,
          },
        );
        try {
          await scanner.start();
        } catch {
          // qr-scanner reports both a denied permission and a missing camera as "Camera not found."
          if (disposed) return;
          const hasCamera = await QrScannerClass.hasCamera();
          if (!disposed) emitError(hasCamera ? "blocked" : "no-camera");
        }
      })
      .catch(() => {
        if (!disposed) emitError("unsupported");
      });

    return () => {
      disposed = true;
      scanner?.destroy();
    };
  }, [isOpen, videoRef, scanRegionSize]);
}
