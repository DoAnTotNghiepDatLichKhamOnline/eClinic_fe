import { useState } from "react";
import { Check, Copy, ExternalLink, QrCode } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { useQrImage } from "@/hooks/useQrImage";
import { AppointmentSlipPrintButton } from "@/shared/components/print/appointment-slip/AppointmentSlipPrintButton";
import { formatFullDate } from "@/utils/dateFormatting";
import type { DatLichResponse } from "@/types/booking.type";
import { timeOf } from "../../appointmentLabels";

interface BookOnBehalfResultProps {
  ticket: DatLichResponse;
  onBookAnother: () => void;
  onClose: () => void;
}

function CopyCode({ label, value, copied, onCopy }: { label: string; value: string; copied: boolean; onCopy: () => void }) {
  const { lang } = useLanguage();
  return (
    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</span>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono font-bold text-slate-900 text-sm truncate max-w-[220px]">{value}</span>
        <button
          type="button"
          onClick={onCopy}
          aria-label={lang === "vi" ? `Sao chép ${label}` : `Copy ${label}`}
          className="p-1 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-200 transition"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}

/** The booked ticket at the counter: queue number, codes, QR and the A5 slip print. */
export function BookOnBehalfResult({ ticket, onBookAnother, onClose }: BookOnBehalfResultProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { qrUrl, qrError } = useQrImage({ kind: "phieu-kham", code: ticket.maPhieuKham }, vi);

  const copy = (text: string, key: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const summary: { label: string; value: string; accent?: boolean }[] = [
    { label: vi ? "Bệnh nhân" : "Patient", value: ticket.hoTenBenhNhan },
    { label: vi ? "Bác sĩ phụ trách" : "Doctor", value: ticket.bacSi?.hoTen ?? "—" },
    { label: vi ? "Phòng khám" : "Clinic Room", value: ticket.phongKham?.tenPhong ?? "—" },
    {
      label: vi ? "Giờ khám dự kiến" : "Expected Time",
      value: `${timeOf(ticket.gioKhamDuKien)} · ${formatFullDate(ticket.ngay, lang)}`,
      accent: true,
    },
  ];

  return (
    <div className="space-y-4 pt-1">
      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Check className="w-5 h-5 shrink-0 text-emerald-600" />
          <div>
            <h4 className="text-sm font-bold text-emerald-900">
              {vi ? "Tiếp nhận & Đặt lịch khám thành công!" : "Appointment Booked Successfully!"}
            </h4>
            <p className="text-xs text-emerald-700">
              {vi ? "Kênh tiếp nhận: HOTLINE / QUẦY TIẾP ĐÓN" : "Channel: HOTLINE / FRONT DESK"}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-200/80 px-3 py-1 text-xs font-extrabold text-emerald-950">
          STT #{ticket.soThuTu}
        </span>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-b border-slate-100 pb-3">
          {summary.map((item) => (
            <div key={item.label}>
              <span className="text-slate-400 block text-[11px]">{item.label}</span>
              <strong className={item.accent ? "text-teal-700" : "text-slate-800"}>{item.value}</strong>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <CopyCode
            label={vi ? "Mã tra cứu ngắn" : "Lookup Code"}
            value={ticket.maTraCuu}
            copied={copiedKey === "maTraCuu"}
            onCopy={() => copy(ticket.maTraCuu, "maTraCuu")}
          />
          <CopyCode
            label={vi ? "Mã phiếu khám" : "Ticket Code"}
            value={ticket.maPhieuKham}
            copied={copiedKey === "maPhieuKham"}
            onCopy={() => copy(ticket.maPhieuKham, "maPhieuKham")}
          />
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {qrUrl ? (
              <img src={qrUrl} alt="QR Code" className="w-18 h-18 border border-slate-200 rounded-lg p-1 bg-white shrink-0" />
            ) : (
              <div className="w-18 h-18 border border-slate-200 rounded-lg bg-white shrink-0" />
            )}
            <div>
              <p className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <QrCode className="w-3.5 h-3.5 text-teal-600" />
                {vi ? "Mã QR Phiếu khám" : "Ticket QR Code"}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {vi
                  ? "Bệnh nhân có thể quét trực tiếp tại màn hình hoặc giữ phiếu in."
                  : "Patient can scan directly on counter screen."}
              </p>
              {qrError && <p className="text-[11px] text-rose-600">{qrError}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <AppointmentSlipPrintButton
              maPhieuKham={ticket.maPhieuKham}
              qr={qrUrl ? { src: qrUrl, caption: vi ? "Quét mã để mở phiếu khám điện tử" : "Scan to open the e-ticket" } : null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50 rounded-lg text-slate-700 transition"
              label={vi ? "In phiếu tiếp đón" : "Print Ticket"}
            />
            {ticket.linkPhieuKham && (
              <a
                href={ticket.linkPhieuKham}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{vi ? "Mở phiếu" : "Open"}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={onBookAnother}
          className="px-4 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 rounded-lg transition"
        >
          {vi ? "Tiếp nhận bệnh nhân khác" : "Book Another Patient"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white rounded-lg transition"
        >
          {vi ? "Đóng" : "Close"}
        </button>
      </div>
    </div>
  );
}
