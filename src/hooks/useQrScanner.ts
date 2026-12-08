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
}

/**
 * Live camera QR scanning into `videoRef` while `isOpen`. `qr-scanner` is imported lazily,
 * and the camera is released when `isOpen` turns false or the component unmounts.
 */
export function useQrScanner({ isOpen, videoRef, onScan, onError }: UseQrScannerOptions) {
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
          { preferredCamera: "environment", returnDetailedScanResult: true },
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
  }, [isOpen, videoRef]);
}
