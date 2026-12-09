import { Fragment } from "react";
import {
  PROFILE_FIELDS,
  PROFILE_SECTIONS,
  SELF_EDITABLE_SECTIONS,
  type ProfileFieldDef,
} from "@/features/admin/doctors/doctorProfileFields";
import type { HoSoBacSiQuanTriResponse } from "@/types/catalog.type";
import { getDoctorLanguageLabel } from "@/utils/doctorLanguages";

interface DoctorSelfProfileViewProps {
  profile: HoSoBacSiQuanTriResponse;
  vi: boolean;
}

const SECTIONS = PROFILE_SECTIONS.filter((section) => SELF_EDITABLE_SECTIONS.includes(section.id));

/** Read-only view of the part the doctor edits, labelled like the form: VI on the left, EN on the right. */
export function DoctorSelfProfileView({ profile, vi }: DoctorSelfProfileViewProps) {
  const empty = (
    <p className="text-[13px] italic text-ink-soft">{vi ? "Chưa cập nhật" : "Not provided"}</p>
  );

  const renderValue = (field: ProfileFieldDef) => {
    const value = profile[field.name as keyof HoSoBacSiQuanTriResponse];
    if (field.kind === "languages") {
      const codes = Array.isArray(value) ? (value as string[]) : [];
      if (codes.length === 0) return empty;
      return (
        <div className="flex flex-wrap gap-1.5">
          {codes.map((code) => (
            <span
              key={code}
              className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800"
            >
              {getDoctorLanguageLabel(code, vi)}
            </span>
          ))}
        </div>
      );
    }
    if (Array.isArray(value)) {
      if (value.length === 0) return empty;
      return (
        <ul className="m-0 list-disc space-y-1 pl-5 text-[13px] text-slate-700">
          {(value as string[]).map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      );
    }
    if (typeof value !== "string" || !value.trim()) return empty;
    return <p className="whitespace-pre-line text-[13px] leading-relaxed text-slate-700">{value}</p>;
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {SECTIONS.map((section, index) => (
        <Fragment key={section.id}>
          <h3
            className={`font-body text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:col-span-2 ${
              index > 0 ? "mt-2 border-t border-slate-200 pt-3" : ""
            }`}
          >
            {vi ? section.title.vi : section.title.en}
          </h3>
          {PROFILE_FIELDS.filter((field) => field.section === section.id).map((field) => (
            <div
              key={field.name}
              className={`grid content-start gap-1 ${field.fullWidth ? "sm:col-span-2" : ""}`}
            >
              {field.kind !== "languages" && (
                <h4 className="text-xs font-semibold text-slate-700">
                  {vi ? field.label.vi : field.label.en}
                </h4>
              )}
              {renderValue(field)}
            </div>
          ))}
        </Fragment>
      ))}
    </div>
  );
}
