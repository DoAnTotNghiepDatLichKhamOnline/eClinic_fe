import { Repeat } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatFullDate } from "@/utils/dateFormatting";
import type { LanKhamTruocItem } from "@/types/consultation.type";
import { getRecurringDiagnoses } from "@/features/doctor/consultation/patientChart.utils";

interface RecurringDiagnosesSectionProps {
  visits: LanKhamTruocItem[];
}

export function RecurringDiagnosesSection({
  visits,
}: RecurringDiagnosesSectionProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const diagnoses = getRecurringDiagnoses(visits);
  const hasEarlierResults = visits.some((visit) => visit.ketQua?.chanDoan?.trim());

  return (
    <section>
      <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
        <Repeat className="h-3.5 w-3.5 text-teal-600" aria-hidden />
        {vi ? "Chẩn đoán lặp lại & mạn tính" : "Recurring & chronic diagnoses"}
      </h3>

      {diagnoses.length > 0 ? (
        <ul className="mt-2 space-y-2">
          {diagnoses.map((item) => (
            <li
              key={item.key}
              className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-semibold text-slate-800 break-words">
                  {item.label}
                </span>
                {item.icdCode && (
                  <span className="rounded border border-slate-200 bg-white px-1.5 font-mono text-[11px] text-slate-600">
                    {item.icdCode}
                  </span>
                )}
                {item.chronic && (
                  <span className="rounded border border-rose-200 bg-rose-50 px-1.5 text-[11px] font-semibold text-rose-700">
                    {vi ? "Mạn tính" : "Chronic"}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {vi ? `${item.count} lần` : `${item.count} visits`} ·{" "}
                {vi ? "Gần nhất" : "Last"} {formatFullDate(item.lastSeenAt, lang)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-xs text-slate-500">
          {hasEarlierResults
            ? vi
              ? "Không có chẩn đoán lặp lại hay bệnh mạn tính."
              : "No recurring or chronic diagnoses."
            : vi
              ? "Chưa có kết quả khám trước."
              : "No earlier results."}
        </p>
      )}
    </section>
  );
}
