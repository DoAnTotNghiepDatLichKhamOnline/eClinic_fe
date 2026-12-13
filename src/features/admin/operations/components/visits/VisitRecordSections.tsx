import type { ReactNode } from "react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatFullDate } from "@/utils/dateFormatting";
import type { KetQuaKhamChiTiet } from "@/types/consultation.type";
import { VitalsGrid } from "./VitalsGrid";
import { PrescriptionTable } from "./PrescriptionTable";
import { NotRecorded, RecordedNone } from "./RecordEmpty";

interface VisitRecordSectionsProps {
  ketQua: KetQuaKhamChiTiet;
  ageYears: number | null | undefined;
}

function RecordSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="border-t border-slate-200 pt-4">
      <h3 id={id} className="mb-2 text-sm font-bold text-slate-900">
        {title}
      </h3>
      {children}
    </section>
  );
}

function RecordText({ value }: { value: string | null | undefined }) {
  return value?.trim() ? (
    <p className="whitespace-pre-line break-words text-sm text-slate-800">{value}</p>
  ) : (
    <NotRecorded />
  );
}

/**
 * The visit record as plain read-only text, in the agreed order:
 * Reason → Vitals → Examination → Diagnosis → Prescription → Advice → Follow-up.
 */
export function VisitRecordSections({ ketQua, ageYears }: VisitRecordSectionsProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const t = (viText: string, enText: string) => (vi ? viText : enText);

  return (
    <div className="space-y-4">
      <RecordSection id="visit-reason" title={t("Lý do khám", "Reason for visit")}>
        <RecordText value={ketQua.lyDoKham} />
      </RecordSection>

      <RecordSection id="visit-vitals" title={t("Sinh hiệu", "Vital signs")}>
        <VitalsGrid sinhHieu={ketQua.sinhHieu} ageYears={ageYears} />
      </RecordSection>

      <RecordSection id="visit-exam" title={t("Khám lâm sàng", "Examination")}>
        <RecordText value={ketQua.khamLamSang} />
      </RecordSection>

      <RecordSection id="visit-diagnosis" title={t("Chẩn đoán", "Diagnosis")}>
        {ketQua.chanDoan?.trim() || ketQua.icdChinh ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-start gap-2">
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                {t("Chính", "Primary")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-line break-words text-sm font-semibold text-slate-900">
                  {ketQua.chanDoan}
                </p>
                {ketQua.icdChinh ? (
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                    <span className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
                      {ketQua.icdChinh.ma}
                    </span>
                    <span>{ketQua.icdChinh.ten}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    {t("Chưa gán mã ICD-10", "No ICD-10 code assigned")}
                  </p>
                )}
              </div>
            </div>
            {ketQua.chanDoanKemTheo?.trim() && (
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {t("Chẩn đoán kèm theo", "Secondary")}
                </p>
                <p className="whitespace-pre-line break-words text-sm text-slate-800">
                  {ketQua.chanDoanKemTheo}
                </p>
              </div>
            )}
          </div>
        ) : (
          <NotRecorded />
        )}
      </RecordSection>

      <RecordSection id="visit-rx" title={t("Đơn thuốc", "Prescription")}>
        <PrescriptionTable donThuoc={ketQua.donThuoc} />
      </RecordSection>

      <RecordSection id="visit-advice" title={t("Lời dặn", "Advice")}>
        <RecordText value={ketQua.ghiChu} />
      </RecordSection>

      <RecordSection id="visit-followup" title={t("Tái khám", "Follow-up")}>
        {ketQua.ngayTaiKhamDeXuat ? (
          <p className="text-sm font-semibold text-slate-800">
            {formatFullDate(ketQua.ngayTaiKhamDeXuat, lang)}
          </p>
        ) : (
          <RecordedNone vi="Không hẹn tái khám" en="No follow-up" />
        )}
      </RecordSection>
    </div>
  );
}
