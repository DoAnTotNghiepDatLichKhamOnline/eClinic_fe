import { Download, QrCode } from "lucide-react";
import type { HoSoNguoiBenhPhieuKham } from "@/types/booking.type";
import { useRecordQrImage } from "@/features/patient/so-kham/hooks/useRecordQrImage";

interface TicketPatientRecordCodesProps {
  hoSoNguoiBenh: HoSoNguoiBenhPhieuKham;
  maLuotKham: string | null | undefined;
  vi: boolean;
}

/** Mã người bệnh kèm QR hồ sơ và mã lượt khám, trên phiếu khám của lượt đã khám xong. */
export function TicketPatientRecordCodes({ hoSoNguoiBenh, maLuotKham, vi }: TicketPatientRecordCodesProps) {
  const { qrUrl, qrError } = useRecordQrImage(hoSoNguoiBenh.maToken, vi);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4 rounded-lg border border-teal-200/80 bg-white/80 p-3">
      {qrUrl ? (
        <img
          src={qrUrl}
          alt={vi ? "Mã QR hồ sơ người bệnh" : "Patient record QR code"}
          className="h-24 w-24 shrink-0 rounded-lg border border-slate-200 p-1 object-contain"
        />
      ) : (
        <div className="grid h-24 w-24 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 p-2 text-center text-[10px] text-slate-500">
          <QrCode size={22} className="mb-1 text-slate-400" />
          {vi ? "Chưa có mã QR" : "QR unavailable"}
        </div>
      )}
      <dl className="flex-1 grid gap-3 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">{vi ? "Mã người bệnh" : "Patient record code"}</dt>
          <dd className="mt-0.5 font-mono text-sm font-black text-slate-900">{hoSoNguoiBenh.maNguoiBenh}</dd>
        </div>
        {maLuotKham && (
          <div>
            <dt className="text-slate-500">{vi ? "Mã lượt khám" : "Examination code"}</dt>
            <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900">{maLuotKham}</dd>
          </div>
        )}
        <div className="sm:col-span-2 space-y-1">
          {qrUrl && (
            <a
              href={qrUrl}
              download={`ho-so-${hoSoNguoiBenh.maNguoiBenh}.png`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition print:hidden"
            >
              <Download size={13} />
              {vi ? "Tải QR hồ sơ" : "Download record QR"}
            </a>
          )}
          {qrError && (
            <p role="alert" className="text-[10px] text-rose-700">
              {qrError}
            </p>
          )}
        </div>
      </dl>
    </div>
  );
}

export default TicketPatientRecordCodes;
