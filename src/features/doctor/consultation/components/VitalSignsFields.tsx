import { Activity } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { ExamVitals } from "../examDraft.utils";

interface VitalFieldConfig {
  field: keyof ExamVitals;
  vi: string;
  en: string;
  min: string;
  max: string;
  step?: string;
  placeholder: string;
}

const VITAL_FIELDS: VitalFieldConfig[] = [
  { field: "mach", vi: "Mạch (l/ph)", en: "Pulse (bpm)", min: "20", max: "250", placeholder: "75" },
  { field: "nhietDo", vi: "Nhiệt độ (°C)", en: "Temp (°C)", min: "30", max: "45", step: "0.1", placeholder: "37.0" },
  { field: "huyetApTamThu", vi: "HA Tâm thu", en: "BP Systolic", min: "50", max: "300", placeholder: "120" },
  { field: "huyetApTamTruong", vi: "HA Tâm trương", en: "BP Diastolic", min: "20", max: "200", placeholder: "80" },
  { field: "nhipTho", vi: "Nhịp thở (l/ph)", en: "Breathing (/min)", min: "5", max: "80", placeholder: "18" },
  { field: "canNang", vi: "Cân nặng (kg)", en: "Weight (kg)", min: "0.3", max: "400", step: "0.01", placeholder: "60" },
  { field: "chieuCao", vi: "Chiều cao (cm)", en: "Height (cm)", min: "20", max: "250", step: "0.1", placeholder: "165" },
];

interface VitalSignsFieldsProps {
  vitals: ExamVitals;
  onChange: (field: keyof ExamVitals, value: string) => void;
  disabled: boolean;
  /** Under-6 patients: weight is required when a prescription is written. */
  showChildWeightHint: boolean;
}

export function VitalSignsFields({
  vitals,
  onChange,
  disabled,
  showChildWeightHint,
}: VitalSignsFieldsProps) {
  const { lang } = useLanguage();

  return (
    <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/70">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
          <Activity className="w-4 h-4 text-teal-600" />
          {lang === "vi" ? "Chỉ số sinh hiệu (Vitals)" : "Vital Signs"}
        </h3>
        {showChildWeightHint && (
          <span className="text-[11px] font-bold text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded border border-amber-300">
            {lang === "vi"
              ? "Trẻ < 72 tháng: Bắt buộc cân nặng nếu kê đơn thuốc"
              : "Child < 6yo: Body weight required for Rx"}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 2xl:grid-cols-7 gap-2.5">
        {VITAL_FIELDS.map(({ field, vi, en, min, max, step, placeholder }) => (
          <div key={field}>
            <label
              htmlFor={`vital-${field}`}
              className="block text-[11px] font-medium text-slate-600 mb-0.5"
            >
              {lang === "vi" ? vi : en}
            </label>
            <input
              id={`vital-${field}`}
              type="number"
              min={min}
              max={max}
              step={step}
              disabled={disabled}
              placeholder={placeholder}
              value={vitals[field]}
              onChange={(e) => onChange(field, e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 bg-white focus:ring-1 focus:ring-teal-500 outline-none disabled:bg-slate-100"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
