import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { History, X, Clock, User, AlertCircle, Check } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { useOverlayDismiss } from "@/hooks/useOverlayDismiss";
import { doctorBookingService, adminBookingService } from "@/services/booking";
import type {
  DonThuoc,
  KetQuaKhamResponse,
  LanSuaBenhAn,
  SinhHieu,
} from "@/types/booking.type";
import { formatDateTime, formatFullDate } from "@/utils/dateFormatting";

interface MedicalRecordHistoryModalProps {
  idLichHen: number | null;
  role: "doctor" | "admin";
  onClose: () => void;
}

const FIELD_LABELS: Record<string, { vi: string; en: string }> = {
  LY_DO_KHAM: { vi: "Lý do khám", en: "Visit Reason" },
  SINH_HIEU: { vi: "Sinh hiệu", en: "Vital Signs" },
  KHAM_LAM_SANG: { vi: "Khám lâm sàng", en: "Clinical Notes" },
  CHAN_DOAN: { vi: "Chẩn đoán chính & ICD-10", en: "Primary Diagnosis & ICD-10" },
  CHAN_DOAN_KEM_THEO: { vi: "Chẩn đoán kèm theo", en: "Secondary Diagnosis" },
  GHI_CHU: { vi: "Lời dặn / Ghi chú", en: "Doctor's Advice" },
  NGAY_TAI_KHAM: { vi: "Ngày tái khám", en: "Follow-up Date" },
  DON_THUOC: { vi: "Đơn thuốc", en: "Prescription" },
};

export function MedicalRecordHistoryModal({
  idLichHen,
  role,
  onClose,
}: MedicalRecordHistoryModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  // Escape and a click on the backdrop close it.
  const backdrop = useOverlayDismiss({ open: Boolean(idLichHen), onDismiss: onClose });

  const { data: response, isLoading, isError } = useQuery({
    queryKey: ["medical-record-history", role, idLichHen],
    queryFn: () => {
      if (!idLichHen) return null;
      return role === "doctor"
        ? doctorBookingService.getLichSuSuaBenhAnBacSi(idLichHen)
        : adminBookingService.getLichSuSuaBenhAnQuanTri(idLichHen);
    },
    enabled: Boolean(idLichHen),
  });

  if (!idLichHen) return null;

  const history = response?.duLieu;

  const renderVitals = (v?: SinhHieu | null) => {
    if (!v) return <span className="text-slate-400 italic">{vi ? "Không ghi nhận" : "None recorded"}</span>;
    const parts: string[] = [];
    if (v.mach) parts.push(`${vi ? "Mạch" : "Pulse"}: ${v.mach} bpm`);
    if (v.nhietDo) parts.push(`${vi ? "Nhiệt độ" : "Temp"}: ${v.nhietDo}°C`);
    if (v.huyetApTamThu && v.huyetApTamTruong) {
      parts.push(`${vi ? "Huyết áp" : "BP"}: ${v.huyetApTamThu}/${v.huyetApTamTruong} mmHg`);
    }
    if (v.nhipTho) parts.push(`${vi ? "Nhịp thở" : "Resp"}: ${v.nhipTho}/m`);
    if (v.canNang) parts.push(`${vi ? "Cân nặng" : "Weight"}: ${v.canNang} kg`);
    if (v.chieuCao) parts.push(`${vi ? "Chiều cao" : "Height"}: ${v.chieuCao} cm`);
    return parts.length > 0 ? parts.join(" · ") : <span className="text-slate-400 italic">{vi ? "Không ghi nhận" : "None recorded"}</span>;
  };

  const renderMedicineList = (medicines?: DonThuoc[]) => {
    if (!medicines || medicines.length === 0) {
      return <span className="text-slate-400 italic">{vi ? "Không kê đơn" : "No prescription"}</span>;
    }
    return (
      <ul className="list-disc list-inside space-y-1 text-xs">
        {medicines.map((m, idx) => (
          <li key={idx}>
            <span className="font-semibold text-slate-800">{m.tenThuoc}</span>
            {m.hamLuong && <span className="text-slate-500"> ({m.hamLuong})</span>}
            <span className="text-slate-600"> — {m.soLuong} {m.donVi ?? ""} ({m.lieuDung ?? ""}, {m.soNgayDung} {vi ? "ngày" : "days"})</span>
          </li>
        ))}
      </ul>
    );
  };

  const EMPTY = <span className="text-slate-400">—</span>;
  const renderText = (value?: string | null) =>
    value?.trim() ? <span className="whitespace-pre-line break-words">{value}</span> : EMPTY;

  /** One field of a record snapshot, rendered for the before/after columns. */
  const renderField = (field: string, record?: Partial<KetQuaKhamResponse> | null): ReactNode => {
    if (!record) return EMPTY;
    switch (field) {
      case "LY_DO_KHAM":
        return renderText(record.lyDoKham);
      case "KHAM_LAM_SANG":
        return renderText(record.khamLamSang);
      case "CHAN_DOAN_KEM_THEO":
        return renderText(record.chanDoanKemTheo);
      case "GHI_CHU":
        return renderText(record.ghiChu);
      case "CHAN_DOAN":
        return record.chanDoan || record.maIcdChinh ? (
          <span className="break-words">
            {record.chanDoan || "—"}
            {record.maIcdChinh && (
              <span className="ml-1 font-mono text-[11px] text-teal-700">[{record.maIcdChinh}]</span>
            )}
          </span>
        ) : (
          EMPTY
        );
      case "SINH_HIEU":
        return record.sinhHieu ? renderVitals(record.sinhHieu) : EMPTY;
      case "NGAY_TAI_KHAM":
        return record.ngayTaiKhamDeXuat ? formatFullDate(record.ngayTaiKhamDeXuat, lang) : EMPTY;
      case "DON_THUOC":
        return renderMedicineList(record.donThuoc);
      default:
        return EMPTY;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[150] flex items-end justify-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:grid sm:place-items-center sm:p-4"
      {...backdrop}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={vi ? "Lịch sử sửa bệnh án" : "Medical Record Edit History"}
        className="flex max-h-[100dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <History size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">
                {vi ? "Lịch sử chỉnh sửa bệnh án" : "Medical Record Edit History"}
              </h2>
              {history && (
                <p className="text-xs text-slate-500">
                  {vi ? "Mã tra cứu" : "Lookup Code"}: <span className="font-semibold text-slate-700">{history.maTraCuu}</span> · {vi ? "Phiên bản hiện tại" : "Current version"}: v{history.phienBanHienTai}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={vi ? "Đóng" : "Close"}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body content */}
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
              <p className="text-xs">{vi ? "Đang tải lịch sử sửa..." : "Loading edit history..."}</p>
            </div>
          ) : isError || !history ? (
            <div className="flex items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              <AlertCircle size={18} className="shrink-0 text-amber-600" />
              <p>{vi ? "Không thể tải lịch sử chỉnh sửa bệnh án hoặc hồ sơ chưa từng bị sửa." : "Could not load edit history or record has not been modified."}</p>
            </div>
          ) : history.cacLanSua.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center text-slate-500">
              <Check className="mb-2 h-10 w-10 text-teal-500 bg-teal-50 p-2 rounded-full" />
              <p className="font-medium text-slate-800">{vi ? "Bệnh án nguyên bản" : "Original Record"}</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                {vi
                  ? "Bệnh án này chưa có lần chỉnh sửa nào kể từ lần lưu đầu tiên."
                  : "This medical record has not undergone any edits since its initial creation."}
              </p>
            </div>
          ) : (
            <div className="relative border-l-2 border-teal-100 pl-6 ml-3 space-y-6">
              {history.cacLanSua.map((lan: LanSuaBenhAn) => (
                <div key={lan.phienBan} className="relative">
                  {/* Dot */}
                  <div className="absolute -left-[31px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-teal-600 text-white ring-4 ring-white text-[9px] font-bold">
                    {lan.phienBan}
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-slate-300 transition">
                    {/* Header of revision */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700">
                          v{lan.phienBan}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-slate-600">
                          <User size={12} className="text-slate-400" />
                          <strong className="text-slate-800">{lan.bacSi?.hoTen ?? (vi ? "Bác sĩ" : "Doctor")}</strong>
                        </span>
                      </div>
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Clock size={12} />
                        {formatDateTime(lan.ngaySua, lang)}
                      </span>
                    </div>

                    {/* Reason for edit */}
                    <div className="mt-3 rounded-lg bg-amber-50/80 p-2.5 text-xs text-amber-900 border border-amber-200/50">
                      <strong>{vi ? "Lý do sửa:" : "Reason for edit:"}</strong> {lan.lyDo || (vi ? "Không ghi rõ" : "Not specified")}
                    </div>

                    {/* Field by field: before | after */}
                    {lan.cacTruongDoi && lan.cacTruongDoi.length > 0 && (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[480px] text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-left text-[11px] text-slate-500">
                              <th scope="col" className="w-1/5 py-1.5 pr-3 font-semibold">
                                {vi ? "Trường" : "Field"}
                              </th>
                              <th scope="col" className="w-2/5 py-1.5 pr-3 font-semibold text-rose-700">
                                {vi ? "Trước" : "Before"}
                              </th>
                              <th scope="col" className="w-2/5 py-1.5 font-semibold text-emerald-800">
                                {vi ? "Sau" : "After"}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 align-top text-slate-800">
                            {lan.cacTruongDoi.map((field) => (
                              <tr key={field}>
                                <th scope="row" className="py-2 pr-3 text-left font-semibold text-slate-600">
                                  {FIELD_LABELS[field]?.[vi ? "vi" : "en"] ?? field}
                                </th>
                                <td className="py-2 pr-3">{renderField(field, lan.truoc)}</td>
                                <td className="py-2">{renderField(field, lan.sau)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 z-10 flex shrink-0 justify-end border-t border-slate-100 bg-slate-50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-slate-800 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700 transition sm:w-auto"
          >
            {vi ? "Đóng" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
