import { Fragment, useId, useState } from "react";
import { DateField } from "@/shared/components/ui/DateField";
import type { HoSoBacSiQuanTriResponse } from "@/types/catalog.type";
import {
  MIN_PRACTICE_YEAR,
  PROFILE_FIELDS,
  PROFILE_SECTIONS,
  getFieldHint,
  todayIso,
  type ProfileFieldDef,
  type ProfileFieldErrors,
  type ProfileSectionId,
} from "../doctorProfileFields";
import { LanguageChecklist } from "./LanguageChecklist";

export const PROFILE_INPUT_CLASS =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 aria-[invalid=true]:border-rose-400";

interface DoctorProfileFieldsProps {
  /** Loaded profile; undefined for a new doctor. Read once, at mount. */
  initial?: HoSoBacSiQuanTriResponse | null;
  errors: ProfileFieldErrors;
  vi: boolean;
  /** Called when a control that fires no form `change` event (the date picker) is edited. */
  onEdit?: () => void;
  /** Only these sections, in `PROFILE_SECTIONS` order; all of them when omitted. */
  sections?: ProfileSectionId[];
}

/**
 * The bilingual profile sections, with no `<form>` and no button: render inside a
 * `grid gap-3 sm:grid-cols-2` container, VI on the left and EN on the right.
 */
export function DoctorProfileFields({
  initial,
  errors,
  vi,
  onEdit,
  sections,
}: DoctorProfileFieldsProps) {
  // Snapshot: a background refetch must not change the defaults under the user.
  const [snapshot] = useState(() => initial ?? null);
  const [licenseDate, setLicenseDate] = useState(snapshot?.ngayCapGiayPhep ?? "");
  const idPrefix = useId();
  const shownSections = sections
    ? PROFILE_SECTIONS.filter((section) => sections.includes(section.id))
    : PROFILE_SECTIONS;

  const textOf = (field: ProfileFieldDef) => {
    const value = snapshot?.[field.name as keyof HoSoBacSiQuanTriResponse];
    if (Array.isArray(value)) return value.join("\n");
    return value === null || value === undefined ? "" : String(value);
  };

  const renderControl = (field: ProfileFieldDef, controlId: string, errorId: string) => {
    const error = errors[field.name];
    const common = {
      id: controlId,
      name: field.name,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? errorId : undefined,
      className: PROFILE_INPUT_CLASS,
    };
    switch (field.kind) {
      case "lines":
      case "textarea":
        return (
          <textarea
            {...common}
            rows={field.kind === "lines" || field.name.startsWith("tieuSu") ? 3 : 2}
            defaultValue={textOf(field)}
          />
        );
      case "number":
        return (
          <input
            {...common}
            type="number"
            inputMode="numeric"
            min={MIN_PRACTICE_YEAR}
            max={new Date().getFullYear()}
            defaultValue={textOf(field)}
          />
        );
      case "date":
        return (
          <>
            <DateField
              id={controlId}
              value={licenseDate}
              max={todayIso()}
              invalid={Boolean(error)}
              aria-label={vi ? field.label.vi : field.label.en}
              onChange={(next) => {
                setLicenseDate(next);
                onEdit?.();
              }}
              className="w-full text-xs"
            />
            <input type="hidden" name={field.name} value={licenseDate} />
          </>
        );
      case "languages":
        return (
          <LanguageChecklist
            name={field.name}
            initial={snapshot?.ngonNguKham ?? []}
            vi={vi}
            invalid={Boolean(error)}
            describedBy={error ? errorId : undefined}
            label={vi ? field.label.vi : field.label.en}
          />
        );
      default:
        return <input {...common} type="text" defaultValue={textOf(field)} />;
    }
  };

  return (
    <>
      {shownSections.map((section, index) => (
        <Fragment key={section.id}>
          <h4
            className={`text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:col-span-2 ${
              index > 0 ? "mt-2 border-t border-slate-200 pt-3" : ""
            }`}
          >
            {vi ? section.title.vi : section.title.en}
          </h4>
          {PROFILE_FIELDS.filter((field) => field.section === section.id).map((field) => {
            const controlId = `${idPrefix}-${field.name}`;
            const errorId = `${controlId}-error`;
            const error = errors[field.name];
            const hint = getFieldHint(field);
            const label = vi ? field.label.vi : field.label.en;
            // The language pills have their own group label; the section heading names them.
            const showLabel = field.kind !== "languages";
            return (
              <Fragment key={field.name}>
                <div
                  data-field={field.name}
                  className={`grid content-start gap-1 text-xs font-semibold text-slate-700 ${
                    field.fullWidth ? "sm:col-span-2" : ""
                  }`}
                >
                  {showLabel && (
                    <label htmlFor={controlId}>
                      {label}
                      {hint && (
                        <span className="ml-1 font-normal text-slate-400">
                          · {vi ? hint.vi : hint.en}
                        </span>
                      )}
                    </label>
                  )}
                  {renderControl(field, controlId, errorId)}
                  {error && (
                    <span id={errorId} className="text-[11px] font-normal text-rose-700">
                      {error}
                    </span>
                  )}
                </div>
                {field.aside && (
                  <p className="self-end pb-2 text-[11px] font-normal text-slate-500">
                    {vi ? field.aside.vi : field.aside.en}
                  </p>
                )}
              </Fragment>
            );
          })}
        </Fragment>
      ))}
    </>
  );
}
