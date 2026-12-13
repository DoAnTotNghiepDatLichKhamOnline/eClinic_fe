import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Printer } from "lucide-react";
import { adminBookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PrintMount } from "@/shared/components/print/PrintMount";
import { usePrintDocument } from "@/shared/components/print/usePrintDocument";
import {
  fromLanKhamQuanTri,
  type PrintVisitData,
} from "@/shared/components/print/visit/printVisitData";
import { VisitRecord } from "@/shared/components/print/visit-record/VisitRecord";
import { VISIT_RECORD_PRINT } from "@/shared/components/print/visit-record/visitRecordPrint";
import { getApiErrorMessage } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";

interface VisitRowPrintButtonProps {
  patientId: number;
  visitId: number;
  disabled: boolean;
  /** The visit date, for the accessible name. */
  dateLabel: string;
}

/**
 * Prints one visit of the history list as the A4 record. The detail is fetched on
 * click under the visit page's query key, so an opened visit comes from cache.
 */
export function VisitRowPrintButton({ patientId, visitId, disabled, dateLabel }: VisitRowPrintButtonProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [visit, setVisit] = useState<PrintVisitData | null>(null);
  const [printedAt, setPrintedAt] = useState(() => new Date());
  // A ref, not state: print() below is the pre-flushSync closure, so it must not read state.
  const titleRef = useRef(`ho-so-kham-${visitId}`);

  const { contentRef, print, isPrinting } = usePrintDocument({
    ...VISIT_RECORD_PRINT,
    documentTitle: () => titleRef.current,
  });

  const busy = loading || isPrinting;
  const failTitle = vi ? "Không in được hồ sơ khám" : "Could not print the record";

  const handleClick = async () => {
    setLoading(true);
    try {
      const res = await queryClient.fetchQuery({
        queryKey: ["booking", "admin-patient-visits", "detail", patientId, visitId],
        queryFn: () => adminBookingService.getChiTietLanKhamQuanTri(patientId, visitId),
        staleTime: 60_000,
      });
      const detail = res.duLieu;
      if (!detail?.ketQua) {
        notifyAuth(
          "error",
          failTitle,
          vi ? "Bác sĩ chưa nhập hồ sơ khám." : "The doctor hasn't entered the visit record yet.",
        );
        return;
      }
      const printVisit = fromLanKhamQuanTri(detail);
      titleRef.current = `ho-so-kham-${printVisit.visit.maLuotKham ?? visitId}`;
      // Mount the template before react-to-print reads contentRef.
      flushSync(() => {
        setVisit(printVisit);
        setPrintedAt(new Date());
      });
      print();
    } catch (cause) {
      notifyAuth(
        "error",
        failTitle,
        getApiErrorMessage(cause, vi ? "Không tải được lượt khám." : "Could not load the visit."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={disabled || busy}
        aria-label={`${vi ? "In hồ sơ khám" : "Print record"} ${dateLabel}`}
        title={disabled ? (vi ? "Bác sĩ chưa nhập hồ sơ khám" : "No visit record yet") : undefined}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? (
          <Loader2 size={14} aria-hidden="true" className="animate-spin" />
        ) : (
          <Printer size={14} aria-hidden="true" />
        )}
        {vi ? "In" : "Print"}
      </button>
      {visit && (
        <PrintMount>
          <VisitRecord ref={contentRef} visits={[visit]} vi={vi} printedAt={printedAt} />
        </PrintMount>
      )}
    </>
  );
}
