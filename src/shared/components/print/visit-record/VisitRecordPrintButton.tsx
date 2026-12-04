import { useState, type ReactNode } from "react";
import { Loader2, Printer } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PrintMount } from "../PrintMount";
import { usePrintDocument } from "../usePrintDocument";
import type { PrintVisitData } from "../visit/printVisitData";
import { VisitRecord } from "./VisitRecord";
import { VISIT_RECORD_PRINT } from "./visitRecordPrint";

export interface VisitRecordPrintButtonProps {
  visits: PrintVisitData[] | null;
  documentTitle: string;
  className?: string;
  label?: ReactNode;
  iconClassName?: string;
  title?: string;
  /** Accessible name, for a button whose visible label is short or hidden. */
  ariaLabel?: string;
}

/** Prints one or more visits as an A4 exam record, one visit per page. */
export function VisitRecordPrintButton({
  visits,
  documentTitle,
  className,
  label,
  iconClassName = "w-3.5 h-3.5",
  title,
  ariaLabel,
}: VisitRecordPrintButtonProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [printedAt, setPrintedAt] = useState(() => new Date());

  const { contentRef, print, isPrinting } = usePrintDocument({
    ...VISIT_RECORD_PRINT,
    documentTitle,
  });

  const isPrintable = !!visits?.length && visits.some((visit) => visit.ketQua != null);
  const tooltip = isPrintable
    ? title
    : vi
      ? "Bác sĩ chưa nhập hồ sơ khám"
      : "The doctor hasn't entered the visit record yet";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPrintedAt(new Date());
          print();
        }}
        disabled={!isPrintable || isPrinting}
        title={tooltip}
        aria-label={ariaLabel}
        className={className}
      >
        {isPrinting ? (
          <Loader2 aria-hidden="true" className={`${iconClassName} animate-spin`} />
        ) : (
          <Printer aria-hidden="true" className={iconClassName} />
        )}
        <span>{label ?? (vi ? "In hồ sơ khám" : "Print record")}</span>
      </button>
      {isPrintable && visits && (
        <PrintMount>
          <VisitRecord ref={contentRef} visits={visits} vi={vi} printedAt={printedAt} />
        </PrintMount>
      )}
    </>
  );
}
