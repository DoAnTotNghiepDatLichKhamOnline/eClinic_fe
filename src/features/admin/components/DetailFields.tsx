import type { ReactNode } from "react";

/** One label/value pair inside a detail modal's `<dl>` grid. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-800">{children}</dd>
    </div>
  );
}

/** Small uppercase heading above a section of a detail modal. */
export function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h5 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
      {children}
    </h5>
  );
}
