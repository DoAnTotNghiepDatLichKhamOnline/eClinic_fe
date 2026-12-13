import { useMemo, useState } from "react";
import { Modal } from "antd";
import { History } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { HoSoNguoiBenhResponse, LuotKhamHoSoResponse } from "@/types/booking.type";
import type { HoSoKhamResponse } from "@/types/consultation.type";
import { RecordSummaryCard } from "@/shared/components/medical/patient-record/RecordSummaryCard";
import { PatientRecordDetails } from "@/shared/components/medical/patient-record/PatientRecordDetails";
import { useRecordQrImage } from "@/features/patient/so-kham/hooks/useRecordQrImage";
import { LatestVitalsSection } from "@/features/doctor/consultation/components/LatestVitalsSection";

interface PatientRecordModalProps {
  open: boolean;
  onClose: () => void;
  record: HoSoNguoiBenhResponse;
  hoSoKham: HoSoKhamResponse;
  onOpenHistory: (idLichHen: number) => void;
}

const FOCUS_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500";

/**
 * Hồ sơ người bệnh đầy đủ (như /ho-so/:ma) trong trang khám, kèm thẻ sinh hiệu lần trước chỉ bác sĩ thấy.
 * "Lịch sử sửa" của một lượt đóng modal này trước, rồi mới mở lịch sử ở `afterClose`,
 * vì modal lịch sử là lớp phủ riêng, không chồng lên được modal AntD.
 */
export function PatientRecordModal({
  open,
  onClose,
  record,
  hoSoKham,
  onOpenHistory,
}: PatientRecordModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [pendingHistoryId, setPendingHistoryId] = useState<number | null>(null);
  const { qrUrl, qrError } = useRecordQrImage(record.tomTat.maToken, vi);

  // Lượt khám của hồ sơ chỉ có mã tra cứu; API lịch sử sửa cần id lịch hẹn.
  const idLichHenTheoMa = useMemo(() => {
    const map = new Map<string, number>();
    hoSoKham.lanKhamTruoc.forEach((visit) => {
      if (visit.ketQua) map.set(visit.maTraCuu.toUpperCase(), visit.idLichHen);
    });
    if (hoSoKham.ketQua) {
      map.set(hoSoKham.lichHen.maTraCuu.toUpperCase(), hoSoKham.lichHen.id);
    }
    return map;
  }, [hoSoKham]);

  const renderVisitActions = (luot: LuotKhamHoSoResponse) => {
    const id = idLichHenTheoMa.get(luot.maTraCuu.toUpperCase());
    if (!luot.ketQua?.ngaySuaCuoi || id == null) return null;
    return (
      <button
        type="button"
        onClick={() => {
          setPendingHistoryId(id);
          onClose();
        }}
        aria-label={
          vi ? `Xem lịch sử sửa lượt ${luot.maLuotKham}` : `View edit history of visit ${luot.maLuotKham}`
        }
        className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded border border-amber-200 transition print:hidden ${FOCUS_CLASS}`}
      >
        <History className="w-3 h-3" aria-hidden />
        {vi ? "Lịch sử sửa" : "Edit history"}
      </button>
    );
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      afterClose={() => {
        if (pendingHistoryId != null) {
          onOpenHistory(pendingHistoryId);
          setPendingHistoryId(null);
        }
      }}
      footer={null}
      width={1040}
      centered
      destroyOnHidden
      classNames={{ body: "max-h-[75vh] overflow-y-auto" }}
      title={
        <div>
          <p className="text-xs font-bold uppercase text-emerald-800">
            {vi ? "Hồ sơ người bệnh" : "Patient record"}
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">
            <span className="font-mono">{record.tomTat.maNguoiBenh}</span> · {record.benhNhan.hoTen}
          </h2>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Chỉ bác sĩ thấy: sinh hiệu đo gần nhất ở các lần khám trước */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
          <LatestVitalsSection visits={hoSoKham.lanKhamTruoc} />
        </div>

        <RecordSummaryCard tomTat={record.tomTat} />

        <PatientRecordDetails
          record={record}
          maLuotKhamChon={record.tomTat.maLuotKhamChon}
          qrUrl={qrUrl}
          qrError={qrError}
          renderVisitActions={renderVisitActions}
        />
      </div>
    </Modal>
  );
}
