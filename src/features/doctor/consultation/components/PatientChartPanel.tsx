import { useState, type ReactNode } from "react";
import { ClipboardList, Clock, Phone, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatFullDate } from "@/utils/dateFormatting";
import { nhanQuanHeGiamHo } from "@/utils/guardianRelationship";
import type { HoSoKhamResponse, LanKhamTruocItem } from "@/types/consultation.type";
import type { GioiTinh } from "@/types/common.type";
import { RecurringDiagnosesSection } from "@/features/doctor/consultation/components/RecurringDiagnosesSection";
import { LatestVitalsSection } from "@/features/doctor/consultation/components/LatestVitalsSection";
import { PreviousVisitsTimeline } from "@/features/doctor/consultation/components/PreviousVisitsTimeline";
import { PreviousVisitModal } from "@/features/doctor/consultation/components/PreviousVisitModal";

interface PatientChartPanelProps {
  hoSoKham: HoSoKhamResponse;
  onOpenHistory: (idLichHen: number) => void;
}

const SECTION_CLASS = "mt-4 border-t border-slate-100 pt-4";
const HEADING_CLASS = "flex items-center gap-1.5 text-xs font-bold text-slate-800";

const genderLabel = (gioiTinh: GioiTinh | undefined, vi: boolean) =>
  gioiTinh === "NAM"
    ? vi ? "Nam" : "Male"
    : gioiTinh === "NU"
      ? vi ? "Nữ" : "Female"
      : vi ? "Khác" : "Other";

export function PatientChartPanel({ hoSoKham, onOpenHistory }: PatientChartPanelProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { lichHen, hoSoBenhNhan, cccdGiamHo, lanKhamTruoc } = hoSoKham;
  const nguoiGiamHo = lichHen.nguoiGiamHo;
  const tienSu = hoSoBenhNhan.tienSuBenhLy?.trim();
  const none = vi ? "(Chưa có)" : "(None)";
  const [selectedVisit, setSelectedVisit] = useState<LanKhamTruocItem | null>(null);
  // Đóng chỉ tắt `visitOpen`, giữ nội dung trong lúc modal chạy hiệu ứng đóng.
  const [visitOpen, setVisitOpen] = useState(false);

  const identityLine = [
    genderLabel(hoSoBenhNhan.gioiTinh, vi),
    hoSoBenhNhan.tuoi != null
      ? vi ? `${hoSoBenhNhan.tuoi} tuổi` : `${hoSoBenhNhan.tuoi} yo`
      : null,
    hoSoBenhNhan.ngaySinh ? formatFullDate(hoSoBenhNhan.ngaySinh, lang) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <aside
      aria-label={vi ? "Hồ sơ bệnh nhân" : "Patient chart"}
      className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-5 xl:sticky xl:top-20 xl:max-h-[calc(100dvh-10rem)] xl:overflow-y-auto"
    >
      {/* 1. Định danh bệnh nhân & lượt khám này */}
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl bg-teal-600 text-white flex items-center justify-center font-black text-lg shrink-0 shadow-sm">
          #{lichHen.soThuTu}
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-800 break-words">
            {hoSoBenhNhan.hoTen}
          </h2>
          <p className="text-xs text-slate-600">{identityLine}</p>
          {hoSoBenhNhan.maNguoiBenh && (
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
              {vi ? "Mã BN" : "Patient code"}
              <span className="rounded border border-slate-200 bg-slate-50 px-1.5 font-mono font-semibold text-slate-700">
                {hoSoBenhNhan.maNguoiBenh}
              </span>
            </p>
          )}
          <p className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
            <Clock className="h-3 w-3" aria-hidden />
            {vi ? "Lượt khám này:" : "This visit:"}{" "}
            {lichHen.gioKhamDuKien?.slice(11, 16) || "—"}
            {lichHen.phongKham?.tenPhong && ` · ${lichHen.phongKham.tenPhong}`}
          </p>
        </div>
      </div>

      <div className="grid gap-x-6 md:grid-cols-2 xl:grid-cols-1">
        {/* 2. Liên hệ & bảo hiểm */}
        <section className={SECTION_CLASS}>
          <h3 className={HEADING_CLASS}>
            <Phone className="h-3.5 w-3.5 text-teal-600" aria-hidden />
            {vi ? "Liên hệ & bảo hiểm" : "Contact & insurance"}
          </h3>
          <dl className="mt-2 space-y-1.5 text-xs">
            <ChartRow label={vi ? "Số điện thoại" : "Phone"}>
              {hoSoBenhNhan.soDienThoai || "—"}
            </ChartRow>
            <ChartRow label={vi ? "CCCD" : "National ID"} mono>
              {hoSoBenhNhan.cccd || none}
            </ChartRow>
            <ChartRow label={vi ? "Thẻ BHYT" : "Insurance card"} mono>
              {hoSoBenhNhan.soBaoHiemYTe || "—"}
            </ChartRow>
            <ChartRow label={vi ? "Địa chỉ" : "Address"}>
              {hoSoBenhNhan.diaChi || "—"}
            </ChartRow>
            <ChartRow label={vi ? "Tài khoản" : "Account"}>
              <span
                className={`font-semibold ${
                  hoSoBenhNhan.daLienKetTaiKhoan ? "text-emerald-700" : "text-slate-500"
                }`}
              >
                {hoSoBenhNhan.daLienKetTaiKhoan
                  ? vi ? "Đã liên kết tài khoản" : "Linked to Account"
                  : vi ? "Chưa liên kết" : "Unlinked"}
              </span>
            </ChartRow>
          </dl>
        </section>

        {/* 3. Người giám hộ */}
        {nguoiGiamHo && (
          <section className={SECTION_CLASS}>
            <h3 className={HEADING_CLASS}>
              <ShieldCheck className="h-3.5 w-3.5 text-amber-600" aria-hidden />
              {vi ? "Người giám hộ" : "Guardian"}
            </h3>
            <dl className="mt-2 space-y-1.5 text-xs">
              <ChartRow label={vi ? "Họ và tên" : "Full name"}>
                {nguoiGiamHo.hoTen || "—"}
              </ChartRow>
              <ChartRow label={vi ? "Quan hệ" : "Relationship"}>
                {nhanQuanHeGiamHo(nguoiGiamHo.quanHe, lang) || "—"}
              </ChartRow>
              <ChartRow label={vi ? "Số điện thoại" : "Phone"}>
                {nguoiGiamHo.soDienThoai || "—"}
              </ChartRow>
              <ChartRow label={vi ? "CCCD người giám hộ" : "Guardian ID"} mono>
                {cccdGiamHo || none}
              </ChartRow>
            </dl>
          </section>
        )}

        {/* 4. Tiền sử bệnh lý */}
        <section className={SECTION_CLASS}>
          <h3 className={HEADING_CLASS}>
            <ClipboardList className="h-3.5 w-3.5 text-amber-600" aria-hidden />
            {vi ? "Tiền sử bệnh lý" : "Medical history"}
          </h3>
          {tienSu ? (
            <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 whitespace-pre-line break-words">
              {tienSu}
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-500">
              {vi ? "Chưa ghi nhận tiền sử bệnh lý." : "No medical history recorded."}
            </p>
          )}
        </section>

        {/* 5. Chẩn đoán lặp lại & mạn tính */}
        <div className={SECTION_CLASS}>
          <RecurringDiagnosesSection visits={lanKhamTruoc} />
        </div>

        {/* 6. Sinh hiệu lần khám trước */}
        <div className={SECTION_CLASS}>
          <LatestVitalsSection visits={lanKhamTruoc} />
        </div>

        {/* 7. Các lần khám trước */}
        <div className={SECTION_CLASS}>
          <PreviousVisitsTimeline
            visits={lanKhamTruoc}
            onSelect={(visit) => {
              setSelectedVisit(visit);
              setVisitOpen(true);
            }}
          />
        </div>
      </div>

      <PreviousVisitModal
        visit={selectedVisit}
        open={visitOpen}
        onClose={() => setVisitOpen(false)}
        onOpenHistory={onOpenHistory}
      />
    </aside>
  );
}

interface ChartRowProps {
  label: string;
  mono?: boolean;
  children: ReactNode;
}

function ChartRow({ label, mono = false, children }: ChartRowProps) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className={`min-w-0 text-right text-slate-800 break-all ${mono ? "font-mono" : ""}`}>
        {children}
      </dd>
    </div>
  );
}
