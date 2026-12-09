import { useMemo, type ReactNode } from "react";
import { Download, User } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { HoSoNguoiBenhResponse, LuotKhamHoSoResponse } from "@/types/booking.type";
import { fromHoSoNguoiBenh } from "@/shared/components/print/visit/printVisitData";
import { VisitRecordPrintButton } from "@/shared/components/print/visit-record/VisitRecordPrintButton";
import { formatFullDate } from "@/utils/dateFormatting";
import { RecordVisitList } from "./RecordVisitList";

interface PatientRecordDetailsProps {
  record: HoSoNguoiBenhResponse;
  /** Lượt mở sẵn và cuộn tới. */
  maLuotKhamChon: string | null;
  qrUrl: string;
  qrError: string;
  /** Nút thêm trên từng dòng lượt khám (vd "Lịch sử sửa" của bác sĩ). */
  renderVisitActions?: (luot: LuotKhamHoSoResponse) => ReactNode;
}

/**
 * Hồ sơ người bệnh đầy đủ: thông tin người bệnh (kèm "In toàn bộ hồ sơ"), các lượt khám và mã QR.
 * Dùng chung cho trang công khai /ho-so/:ma và modal hồ sơ của bác sĩ.
 */
export function PatientRecordDetails({
  record,
  maLuotKhamChon,
  qrUrl,
  qrError,
  renderVisitActions,
}: PatientRecordDetailsProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const printVisits = useMemo(() => fromHoSoNguoiBenh(record), [record]);
  const maNguoiBenh = record.tomTat.maNguoiBenh;

  return (
    <div className="space-y-6">
      {/* Patient Full Details Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <User size={18} className="text-emerald-700" />
            <h3 className="text-base font-bold text-slate-900">
              {vi ? "Thông tin người bệnh" : "Patient Information"}
            </h3>
          </div>
          {/* In cả hồ sơ (mọi lượt, mỗi lượt một trang); in riêng từng lượt ở nút In của dòng. */}
          <VisitRecordPrintButton
            visits={printVisits}
            documentTitle={`ho-so-${maNguoiBenh}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50 print:hidden"
            iconClassName="h-3.5 w-3.5"
            label={vi ? "In toàn bộ hồ sơ" : "Print full record"}
            title={vi ? `In ${record.luotKham.length} lượt khám` : `Print ${record.luotKham.length} visits`}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div>
            <span className="text-slate-500">{vi ? "Mã người bệnh" : "Patient Record Code"}</span>
            <p className="text-sm font-mono font-bold text-slate-900 mt-0.5">{maNguoiBenh}</p>
          </div>
          <div>
            <span className="text-slate-500">{vi ? "Họ và tên" : "Full Name"}</span>
            <p className="text-sm font-bold text-slate-900 mt-0.5">{record.benhNhan.hoTen}</p>
          </div>
          <div>
            <span className="text-slate-500">{vi ? "Ngày sinh / Giới tính" : "Birth Date / Gender"}</span>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {formatFullDate(record.benhNhan.ngaySinh, lang)}
              {record.benhNhan.gioiTinh ? ` (${record.benhNhan.gioiTinh})` : ""}
            </p>
          </div>
          <div>
            <span className="text-slate-500">{vi ? "Số CCCD" : "National ID"}</span>
            <p className="text-sm font-bold text-slate-900 mt-0.5">{record.benhNhan.cccdChe || "—"}</p>
          </div>
        </div>
      </div>

      <RecordVisitList
        key={maNguoiBenh}
        luotKham={record.luotKham}
        maLuotKhamChon={maLuotKhamChon}
        printVisits={printVisits}
        vi={vi}
        renderVisitActions={renderVisitActions}
      />

      {/* QR Code and Actions footer */}
      {qrUrl && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={qrUrl} alt="QR hồ sơ người bệnh" className="h-20 w-20 rounded-lg border border-slate-200 p-1" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                {vi ? "Mã QR hồ sơ người bệnh" : "Patient Record QR Code"}
              </p>
              <p className="text-[11px] text-slate-500">
                {vi ? "Quét để mở nhanh hồ sơ người bệnh" : "Scan to quickly open this patient record"}
              </p>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 print:hidden sm:w-auto">
            <a
              href={qrUrl}
              download={`ho-so-${maNguoiBenh}.png`}
              className="inline-flex w-full min-h-11 items-center justify-center gap-1.5 rounded-xl sm:w-auto sm:min-h-0 border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Download size={14} />
              {vi ? "Tải ảnh QR" : "Download QR"}
            </a>
          </div>
        </div>
      )}
      {qrError && (
        <p role="alert" className="text-sm text-rose-700">
          {qrError}
        </p>
      )}
    </div>
  );
}

export default PatientRecordDetails;
