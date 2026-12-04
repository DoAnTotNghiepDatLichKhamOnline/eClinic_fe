import { useEffect, useRef, type MouseEvent } from "react";

/** Open overlays, oldest first: Escape only reaches the top one, so a dialog over a modal closes alone. */
const openOverlays: symbol[] = [];

interface UseOverlayDismissOptions {
  open?: boolean;
  /** Called on Escape and, when `closeOnBackdrop`, on a click on the backdrop itself. */
  onDismiss: () => void;
  /** While true (a submit in flight) neither Escape nor the backdrop dismisses. */
  disabled?: boolean;
  closeOnBackdrop?: boolean;
}

/**
 * Escape and backdrop-click dismissal for a modal overlay; spread the result on the backdrop element.
 * A click counts only when both the press and the release land on the backdrop itself, so bubbled clicks
 * from inside, clicks in portalled popups (date pickers, menus) and a text selection dragged out of the
 * dialog never close it. Also locks page scroll while any overlay is open.
 */
export function useOverlayDismiss({
  open = true,
  onDismiss,
  disabled = false,
  closeOnBackdrop = true,
}: UseOverlayDismissOptions) {
  const latest = useRef({ onDismiss, disabled });
  const pressedOnBackdrop = useRef(false);

  useEffect(() => {
    latest.current = { onDismiss, disabled };
  });

  useEffect(() => {
    if (!open) return;
    const id = Symbol("overlay");
    openOverlays.push(id);
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (openOverlays[openOverlays.length - 1] !== id) return;
      if (!latest.current.disabled) latest.current.onDismiss();
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      openOverlays.splice(openOverlays.indexOf(id), 1);
      if (openOverlays.length === 0) document.body.style.overflow = "";
    };
  }, [open]);

  return {
    onMouseDown: (event: MouseEvent<HTMLElement>) => {
      pressedOnBackdrop.current = event.target === event.currentTarget;
    },
    onClick: (event: MouseEvent<HTMLElement>) => {
      const onBackdrop = pressedOnBackdrop.current && event.target === event.currentTarget;
      pressedOnBackdrop.current = false;
      if (onBackdrop && closeOnBackdrop && !disabled) onDismiss();
    },
  };
}
