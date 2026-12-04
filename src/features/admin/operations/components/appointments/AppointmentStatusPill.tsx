import { useLanguage } from "@/shared/context/LanguageContext";
import type { TrangThaiLichHen } from "@/types/common.type";
import { STATUS_LABELS } from "../../appointmentLabels";

/** Appointment status as text plus colour, never colour alone. */
export function AppointmentStatusPill({ status }: { status: TrangThaiLichHen }) {
  const { lang } = useLanguage();
  const label = STATUS_LABELS[status];
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${label.className}`}
    >
      {lang === "vi" ? label.vi : label.en}
    </span>
  );
}
