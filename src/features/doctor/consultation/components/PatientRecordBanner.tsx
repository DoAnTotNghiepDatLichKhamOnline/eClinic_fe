import { useState } from "react";
import { ClipboardList, FileText, Loader2, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatFullDate } from "@/utils/dateFormatting";
import { nhanQuanHeGiamHo } from "@/utils/guardianRelationship";
import { getApiErrorMessage } from "@/utils/apiError";
import type { HoSoKhamResponse } from "@/types/consultation.type";
import type { GioiTinh } from "@/types/common.type";
import { useDoctorPatientRecord } from "@/features/doctor/consultation/hooks/useDoctorPatientRecord";
import { RecurringDiagnosesSection } from "@/features/doctor/consultation/components/RecurringDiagnosesSection";
import { PatientRecordModal } from "@/features/doctor/consultation/components/PatientRecordModal";

interface PatientRecordBannerProps {
  hoSoKham: HoSoKhamResponse;
  onOpenHistory: (idLichHen: number) => void;
}

const HEADING_CLASS = "flex items-center gap-1.5 text-xs font-bold text-slate-800";

const genderLabel = (gioiTinh: GioiTinh | undefined, vi: boolean) =>
  gioiTinh === "NAM"
    ? vi ? "Nam" : "Male"
    : gioiTinh === "NU"
      ? vi ? "Nữ" : "Female"
      : vi ? "Khác" : "Other";

/**
 * Banner hồ sơ người bệnh trên trang khám (kiểu thẻ "Hồ sơ người bệnh của tôi"): mã người bệnh,
 * dòng định danh, người giám hộ, tiền sử bệnh lý, chẩn đoán lặp lại; nút mở hồ sơ đầy đủ trong modal.
 */
export function PatientRecordBanner({ hoSoKham, onOpenHistory }: PatientRecordBannerProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [open, setOpen] = useState(false);
  const { lichHen, hoSoBenhNhan, cccdGiamHo, lanKhamTruoc } = hoSoKham;
  const { data: record, isLoading, error, refetch } = useDoctorPatientRecord(lichHen.id);
  const nguoiGiamHo = lichHen.nguoiGiamHo;
  const tienSu = hoSoBenhNhan.tienSuBenhLy?.trim();
  const maNguoiBenh = hoSoBenhNhan.maNguoiBenh ?? record?.tomTat.maNguoiBenh ?? "—";

  const identityLine = [
    hoSoBenhNhan.hoTen,
    genderLabel(hoSoBenhNhan.gioiTinh, vi),
    hoSoBenhNhan.tuoi != null
      ? vi ? `${hoSoBenhNhan.tuoi} tuổi` : `${hoSoBenhNhan.tuoi} yo`
      : null,
    hoSoBenhNhan.ngaySinh ? formatFullDate(hoSoBenhNhan.ngaySinh, lang) : null,
    hoSoBenhNhan.daLienKetTaiKhoan
      ? vi ? "Đã liên kết tài khoản" : "Linked to an account"
      : vi ? "Chưa liên kết tài khoản" : "Not linked to an account",
  ]
    .filter(Boolean)
    .join(" · ");

  const guardianLine = nguoiGiamHo
    ? [
        [
          nguoiGiamHo.hoTen,
          nguoiGiamHo.quanHe ? `(${nhanQuanHeGiamHo(nguoiGiamHo.quanHe, lang)})` : null,
        ]
          .filter(Boolean)
          .join(" "),
        nguoiGiamHo.soDienThoai,
        cccdGiamHo ? `CCCD ${cccdGiamHo}` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  const renderAction = () => {
    if (isLoading) {
      return (
        <button
          type="button"
          disabled
          className="inline-flex h-[38px] items-center gap-1.5 rounded-md bg-[#15553e] px-5 text-[13px] font-bold text-white opacity-60"
        >
          <Loader2 size={14} className="animate-spin" aria-hidden />
          {vi ? "Đang tải hồ sơ…" : "Loading record…"}
        </button>
      );
    }
    if (error || !record) {
      return (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span role="alert" className="text-rose-700">
            {getApiErrorMessage(
              error,
              vi ? "Không tải được hồ sơ người bệnh." : "Could not load the patient record.",
            )}
          </span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="font-semibold text-[#15553e] underline underline-offset-2 hover:text-[#0f3d2c]"
          >
            {vi ? "Thử lại" : "Retry"}
          </button>
        </div>
      );
    }
    if (record.tomTat.soLuotKham === 0) {
      return (
        <p className="max-w-xs text-xs text-slate-600">
          {vi
            ? "Người bệnh chưa có lượt khám nào hoàn thành, chưa có hồ sơ để xem."
            : "No completed visits yet, so there is no record to view."}
        </p>
      );
    }
    return (
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="inline-flex h-[38px] items-center gap-1.5 rounded-md bg-[#15553e] px-5 text-[13px] font-bold text-white hover:bg-[#0f3d2c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15553e]"
      >
        {vi ? "Xem hồ sơ người bệnh" : "View patient record"}
      </button>
    );
  };

  return (
    <section
      aria-label={vi ? "Hồ sơ người bệnh" : "Patient record"}
      className="rounded-lg border border-[#c5e0d0] bg-[#f6fbf8] px-[22px] py-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#e1f1e8] text-[#15553e]">
            <FileText size={20} aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="text-[13px] font-bold uppercase tracking-[0.04em] text-[#29473a]">
              {vi ? "Hồ sơ người bệnh" : "Patient record"}
            </h2>
            <p className="mt-1.5 text-sm text-[#375041]">
              {vi ? "Mã người bệnh: " : "Patient record code: "}
              <span className="font-mono font-extrabold text-[#18372b]">{maNguoiBenh}</span>
            </p>
            <p className="mt-0.5 text-xs text-[#697b72] break-words">{identityLine}</p>
          </div>
        </div>
        {renderAction()}
      </div>

      {nguoiGiamHo && (
        <p className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#c5e0d0] pt-3 text-xs text-[#375041]">
          <ShieldCheck className="h-3.5 w-3.5 text-amber-600" aria-hidden />
          <span className="font-semibold">{vi ? "Người giám hộ:" : "Guardian:"}</span>
          <span className="break-words">{guardianLine || "—"}</span>
        </p>
      )}

      <div className="mt-4 grid gap-4 border-t border-[#c5e0d0] pt-4 md:grid-cols-2">
        <section>
          <h3 className={HEADING_CLASS}>
            <ClipboardList className="h-3.5 w-3.5 text-amber-600" aria-hidden />
            {vi ? "Tiền sử bệnh lý" : "Medical history"}
          </h3>
          {tienSu ? (
            <p className="mt-2 max-h-32 overflow-y-auto rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 whitespace-pre-line break-words">
              {tienSu}
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-500">
              {vi ? "Chưa ghi nhận tiền sử bệnh lý." : "No medical history recorded."}
            </p>
          )}
        </section>

        <RecurringDiagnosesSection visits={lanKhamTruoc} />
      </div>

      {record && (
        <PatientRecordModal
          open={open}
          onClose={() => setOpen(false)}
          record={record}
          hoSoKham={hoSoKham}
          onOpenHistory={onOpenHistory}
        />
      )}
    </section>
  );
}
