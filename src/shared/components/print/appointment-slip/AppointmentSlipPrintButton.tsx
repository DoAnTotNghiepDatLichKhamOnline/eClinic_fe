import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Printer } from "lucide-react";
import { patientBookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PrintMount } from "../PrintMount";
import { usePrintDocument } from "../usePrintDocument";
import { AppointmentSlip } from "./AppointmentSlip";
import slipCss from "./appointment-slip.css?inline";

export interface AppointmentSlipPrintButtonProps {
  maPhieuKham: string;
  qr: { src: string; caption: string } | null;
  className?: string;
  label?: ReactNode;
}

const PRINTABLE_STATUSES = new Set(["DA_XAC_NHAN", "DA_HOAN_THANH"]);

/** Loads the ticket and prints it as an A5 slip; the template stays off-screen. */
export function AppointmentSlipPrintButton({
  maPhieuKham,
  qr,
  className,
  label,
}: AppointmentSlipPrintButtonProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [printedAt, setPrintedAt] = useState(() => new Date());

  const ticketQuery = useQuery({
    queryKey: ["booking", "phieu-kham", maPhieuKham],
    queryFn: () => patientBookingService.traCuuPhieuKham(maPhieuKham),
  });
  const ticket = ticketQuery.data?.duLieu;

  const { contentRef, print, isPrinting } = usePrintDocument({
    paper: "A5",
    css: slipCss,
    documentTitle: () => `phieu-kham-${ticket?.maTraCuu ?? ""}`,
  });

  const isPrintable = !!ticket && PRINTABLE_STATUSES.has(ticket.trangThai);
  const isBusy = ticketQuery.isLoading || isPrinting;
  const errorText = ticketQuery.isError
    ? vi
      ? "Không tải được dữ liệu phiếu khám để in."
      : "Could not load the ticket data to print."
    : ticket && !isPrintable
      ? vi
        ? "Lịch hẹn không còn hiệu lực — không in phiếu."
        : "This appointment is no longer active — the slip cannot be printed."
      : "";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPrintedAt(new Date());
          print();
        }}
        disabled={isBusy || !isPrintable}
        className={className}
      >
        {isBusy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Printer className="w-3.5 h-3.5" />
        )}
        <span>{label ?? (vi ? "In phiếu khám" : "Print slip")}</span>
      </button>
      {errorText && (
        <p role="alert" className="text-[11px] text-rose-600">
          {errorText}
        </p>
      )}
      {ticket && (
        <PrintMount>
          <AppointmentSlip ref={contentRef} ticket={ticket} qr={qr} vi={vi} printedAt={printedAt} />
        </PrintMount>
      )}
    </>
  );
}
