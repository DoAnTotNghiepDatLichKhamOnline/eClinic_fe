import { useLanguage } from "@/shared/context/LanguageContext";
import type { KhungGioResponse } from "@/types/booking.type";
import { timeOf } from "../../appointmentLabels";

interface TimeSlotButtonsProps {
  /** One shift's slots from /api/booking/khung-gio; each `gioBatDau` is a full LocalDateTime. */
  slots: KhungGioResponse[];
  /** `gioBatDau` of the selected slot of this shift, if any */
  selected: string | null;
  onSelect: (gioBatDau: string) => void;
  /** `gioBatDau` of the appointment's current slot: shown disabled as "current" */
  currentStart?: string;
}

const slotClass = (selected: boolean) =>
  `rounded-lg border px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
    selected
      ? "border-teal-600 bg-teal-600 text-white"
      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
  } disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400`;

/** The bookable one-hour slots of a shift as toggle buttons ("08:00–09:00 · còn 3"). */
export function TimeSlotButtons({
  slots,
  selected,
  onSelect,
  currentStart,
}: TimeSlotButtonsProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  return (
    <div className="flex flex-wrap gap-1.5">
      {slots.map((khung) => {
        const isCurrent = khung.gioBatDau === currentStart;
        const isSelected = selected === khung.gioBatDau;
        return (
          <button
            key={khung.gioBatDau}
            type="button"
            aria-pressed={isSelected}
            disabled={khung.hetCho || khung.soChoConLai <= 0 || isCurrent}
            onClick={() => onSelect(khung.gioBatDau)}
            className={slotClass(isSelected)}
          >
            {timeOf(khung.gioBatDau)}–{timeOf(khung.gioKetThuc)} ·{" "}
            {isCurrent
              ? vi
                ? "lịch hiện tại"
                : "current"
              : vi
                ? `còn ${khung.soChoConLai}`
                : `${khung.soChoConLai} left`}
          </button>
        );
      })}
    </div>
  );
}
