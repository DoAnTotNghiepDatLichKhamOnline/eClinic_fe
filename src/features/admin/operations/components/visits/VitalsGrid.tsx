import { useLanguage } from "@/shared/context/LanguageContext";
import type { SinhHieu } from "@/types/consultation.type";
import { VITAL_FIELDS, vitalFlag, vitalValue } from "@/utils/vitalSigns";
import { NotRecorded } from "./RecordEmpty";

interface VitalsGridProps {
  sinhHieu: SinhHieu | null | undefined;
  ageYears: number | null | undefined;
}

const FLAG_STYLES = {
  H: { className: "bg-rose-50 text-rose-700 border-rose-200", vi: "Cao", en: "High" },
  L: { className: "bg-sky-50 text-sky-700 border-sky-200", vi: "Thấp", en: "Low" },
} as const;

/** Six vital tiles with units; H/L chips only where an adult reference range applies. */
export function VitalsGrid({ sinhHieu, ageYears }: VitalsGridProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";

  if (!sinhHieu) return <NotRecorded />;

  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {VITAL_FIELDS.map((field) => {
        const value = vitalValue(field.key, sinhHieu);
        const flag = value ? vitalFlag(field.key, sinhHieu, ageYears) : null;
        const flagStyle = flag ? FLAG_STYLES[flag] : null;
        return (
          <div
            key={field.key}
            className="min-w-0 rounded-lg border border-slate-200 px-3 py-2"
          >
            <dt className="text-xs font-medium text-slate-500">
              {vi ? field.vi : field.en}
            </dt>
            <dd className="mt-0.5 flex flex-wrap items-baseline gap-1.5">
              {value ? (
                <>
                  <span className="text-base font-semibold tabular-nums text-slate-900">
                    {value}
                  </span>
                  <span className="text-xs text-slate-500">
                    {vi ? field.unitVi : field.unitEn}
                  </span>
                </>
              ) : (
                <span className="text-base text-slate-400">
                  <span aria-hidden="true">—</span>
                  <span className="sr-only">{vi ? "không đo" : "not measured"}</span>
                </span>
              )}
              {flag && flagStyle && (
                <span
                  title={vi ? flagStyle.vi : flagStyle.en}
                  className={`rounded border px-1.5 text-[11px] font-bold ${flagStyle.className}`}
                >
                  <span aria-hidden="true">{flag}</span>
                  <span className="sr-only">{vi ? flagStyle.vi : flagStyle.en}</span>
                </span>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
