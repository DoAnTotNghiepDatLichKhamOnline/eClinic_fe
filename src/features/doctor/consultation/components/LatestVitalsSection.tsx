import { Activity } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatFullDate } from "@/utils/dateFormatting";
import type { LanKhamTruocItem, SinhHieu } from "@/types/consultation.type";
import { getLatestVitals } from "@/features/doctor/consultation/patientChart.utils";

interface LatestVitalsSectionProps {
  visits: LanKhamTruocItem[];
}

const showValue = (value?: number | null) => value ?? "—";

export function LatestVitalsSection({ visits }: LatestVitalsSectionProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const latest = getLatestVitals(visits);

  return (
    <section>
      <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
        <Activity className="h-3.5 w-3.5 text-teal-600" aria-hidden />
        {vi ? "Sinh hiệu lần khám trước" : "Last recorded vitals"}
      </h3>

      {latest ? (
        <>
          <p className="mt-1 text-[11px] text-slate-500">
            {formatFullDate(latest.measuredAt, lang)} ·{" "}
            {vi ? "BS." : "Dr."} {latest.doctorName}
          </p>
          <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2">
            {buildCells(latest.sinhHieu, vi).map((cell) => (
              <div
                key={cell.label}
                className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-1.5"
              >
                <dt className="text-[11px] text-slate-500">{cell.label}</dt>
                <dd className="text-sm font-semibold tabular-nums text-slate-800">
                  {cell.value}
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="mt-1 text-xs text-slate-500">
          {vi
            ? "Chưa có sinh hiệu từ các lần khám trước."
            : "No vitals recorded at earlier visits."}
        </p>
      )}
    </section>
  );
}

function buildCells(
  sinhHieu: SinhHieu,
  vi: boolean,
) {
  const { huyetApTamThu, huyetApTamTruong } = sinhHieu;
  const bloodPressure =
    huyetApTamThu == null && huyetApTamTruong == null
      ? "—"
      : `${showValue(huyetApTamThu)}/${showValue(huyetApTamTruong)}`;

  return [
    { label: vi ? "Mạch (l/ph)" : "Pulse (bpm)", value: showValue(sinhHieu.mach) },
    { label: vi ? "Nhiệt độ (°C)" : "Temp (°C)", value: showValue(sinhHieu.nhietDo) },
    { label: vi ? "Huyết áp (mmHg)" : "BP (mmHg)", value: bloodPressure },
    { label: vi ? "Nhịp thở (l/ph)" : "Breathing (/min)", value: showValue(sinhHieu.nhipTho) },
    { label: vi ? "Cân nặng (kg)" : "Weight (kg)", value: showValue(sinhHieu.canNang) },
    { label: vi ? "Chiều cao (cm)" : "Height (cm)", value: showValue(sinhHieu.chieuCao) },
  ];
}
