import type { ReactNode } from "react";

/**
 * Off-screen host for a print template. It is a zero-size clipped box, not
 * `display:none`, so the template's images still load and react-to-print can
 * clone a laid-out node. Put `contentRef` on the child template, not on this
 * mount, so the clone does not inherit the zero height.
 */
export function PrintMount({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: 0,
        height: 0,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      {children}
    </div>
  );
}
