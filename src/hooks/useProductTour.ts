import { useCallback, useEffect, useRef } from "react";
import { driver } from "driver.js";
import type { DriveStep, Driver } from "driver.js";

interface UseProductTourOptions {
  pageKey: string;
  steps: DriveStep[];
  enabled?: boolean;
  autoStart?: boolean;
}

export function useProductTour({
  pageKey,
  steps,
  enabled = true,
  autoStart = false,
}: UseProductTourOptions) {
  const driverRef = useRef<Driver | null>(null);
  const storageKey = `eclinic_tour_seen_${pageKey}`;

  const startTour = useCallback(() => {
    if (!enabled) return;

    driverRef.current?.destroy();
    const tourDriver = driver({
      steps,
      animate: true,
      allowClose: true,
      allowScroll: true,
      showProgress: true,
      nextBtnText: "Tiếp theo",
      prevBtnText: "Quay lại",
      popoverClass: "eclinic-tour-popover",
      stagePadding: 8,
      stageRadius: 12,
    });

    driverRef.current = tourDriver;
    tourDriver.drive();
  }, [enabled, steps]);

  useEffect(() => {
    if (!enabled || !autoStart || localStorage.getItem(storageKey) === "true") {
      return;
    }

    const timerId = window.setTimeout(() => {
      if (localStorage.getItem(storageKey) === "true") return;
      localStorage.setItem(storageKey, "true");
      startTour();
    }, 0);

    return () => window.clearTimeout(timerId);
  }, [autoStart, enabled, startTour, storageKey]);

  useEffect(
    () => () => {
      driverRef.current?.destroy();
      driverRef.current = null;
    },
    [],
  );

  return { startTour };
}
