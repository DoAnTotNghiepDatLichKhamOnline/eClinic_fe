import { useState, type ReactNode } from "react";
import { Loader2, Printer } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PrintMount } from "../PrintMount";
import { usePrintDocument } from "../usePrintDocument";
import type { PrintVisitData } from "../visit/printVisitData";
import { Prescription } from "./Prescription";
import rxCss from "./prescription.css?inline";

export interface PrescriptionPrintButtonProps {
  data: PrintVisitData | null;
  className?: string;
  label?: ReactNode;
  iconClassName?: string;
  title?: string;
}

/** Prints the visit's prescription as an A5 TT 26/2025 form; the template stays off-screen. */
export function PrescriptionPrintButton({
  data,
  className,
  label,
  iconClassName = "w-3.5 h-3.5",
  title,
}: PrescriptionPrintButtonProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [printedAt, setPrintedAt] = useState(() => new Date());

  const { contentRef, print, isPrinting } = usePrintDocument({
    paper: "A5",
    css: rxCss,
    margin: "8mm 10mm 10mm",
    documentTitle: () => `don-thuoc-${data?.visit.maLuotKham ?? data?.visit.maTraCuu ?? ""}`,
  });

  const isPrintable = !!data?.ketQua?.donThuoc?.length;
  const tooltip = isPrintable
    ? title
    : vi
      ? "Lượt khám này không kê đơn"
      : "No prescription for this visit";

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
        className={className}
      >
        {isPrinting ? (
          <Loader2 className={`${iconClassName} animate-spin`} />
        ) : (
          <Printer className={iconClassName} />
        )}
        <span>{label ?? (vi ? "In đơn thuốc" : "Print prescription")}</span>
      </button>
      {isPrintable && data && (
        <PrintMount>
          <Prescription ref={contentRef} data={data} printedAt={printedAt} />
        </PrintMount>
      )}
    </>
  );
}
