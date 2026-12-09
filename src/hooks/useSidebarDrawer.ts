import { useCallback, useEffect, useRef, useState } from "react";
import { useMediaQuery } from "./useMediaQuery";
import { useOverlayDismiss } from "./useOverlayDismiss";

/**
 * Off-canvas sidebar drawer for narrow screens.
 * - Pairs with `useCollapsibleSidebar` (desktop collapse): while the query matches the sidebar is a drawer,
 *   otherwise it is the collapsible desktop sidebar. Only one of the two is active at a time.
 * - The drawer closes itself when the screen widens past the query, so it never reopens on its own.
 * - Spread `backdropProps` on the backdrop: Escape, backdrop click and the page scroll lock come from `useOverlayDismiss`.
 * - Put `triggerRef` on the button that opens the drawer; focus returns to it when the drawer closes.
 */
export function useSidebarDrawer(query = "(max-width: 900px)") {
  const isDrawerMode = useMediaQuery(query);
  const [openState, setOpenState] = useState(false);
  const isOpen = isDrawerMode && openState;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const open = useCallback(() => setOpenState(true), []);
  const close = useCallback(() => setOpenState(false), []);

  useEffect(() => {
    if (!isDrawerMode) setOpenState(false);
  }, [isDrawerMode]);

  useEffect(() => {
    if (wasOpenRef.current && !isOpen) triggerRef.current?.focus();
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  const backdropProps = useOverlayDismiss({ open: isOpen, onDismiss: close, closeOnBackdrop: true });

  return { isDrawerMode, isOpen, open, close, backdropProps, triggerRef };
}
