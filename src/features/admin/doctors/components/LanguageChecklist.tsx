import { DOCTOR_LANGUAGE_OPTIONS, getDoctorLanguageLabel } from "@/utils/doctorLanguages";

interface LanguageChecklistProps {
  name: string;
  /** Saved codes, in saved order. */
  initial: string[];
  vi: boolean;
  invalid?: boolean;
  describedBy?: string;
  label: string;
}

/**
 * One pill checkbox per language. Saved codes come first, in saved order, so the form posts
 * them back in that order; a saved code outside the list still round-trips, labelled by its code.
 */
export function LanguageChecklist({
  name,
  initial,
  vi,
  invalid = false,
  describedBy,
  label,
}: LanguageChecklistProps) {
  const saved = initial.filter(
    (code, index) =>
      initial.findIndex((other) => other.toLowerCase() === code.toLowerCase()) === index,
  );
  const savedLower = saved.map((code) => code.toLowerCase());
  const codes = [
    ...saved,
    ...DOCTOR_LANGUAGE_OPTIONS.map((option) => option.code).filter(
      (code) => !savedLower.includes(code.toLowerCase()),
    ),
  ];

  return (
    <div
      role="group"
      aria-label={label}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className="flex flex-wrap gap-1.5"
    >
      {codes.map((code) => (
        <label
          key={code}
          className="inline-flex min-h-6 cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 transition-colors focus-within:ring-1 focus-within:ring-teal-500 hover:border-teal-300 has-[:checked]:border-teal-300 has-[:checked]:bg-teal-50 has-[:checked]:text-teal-800"
        >
          <input
            type="checkbox"
            name={name}
            value={code}
            defaultChecked={savedLower.includes(code.toLowerCase())}
            className="h-3.5 w-3.5 accent-teal-700"
          />
          {getDoctorLanguageLabel(code, vi)}
        </label>
      ))}
    </div>
  );
}
