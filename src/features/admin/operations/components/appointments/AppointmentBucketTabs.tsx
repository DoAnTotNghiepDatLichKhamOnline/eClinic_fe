import { useLanguage } from "@/shared/context/LanguageContext";
import type { SoLichHenTheoTrangThai } from "@/types/booking.type";
import {
  APPOINTMENT_BUCKETS,
  bucketCount,
  type AppointmentBucket,
} from "../../appointmentLabels";

interface AppointmentBucketTabsProps {
  bucket: AppointmentBucket;
  /** Omitted while the counts load or when they failed */
  counts?: SoLichHenTheoTrangThai;
  onChange: (bucket: AppointmentBucket) => void;
}

const bucketButtonClass = (active: boolean) =>
  `pb-2 px-3 text-xs font-bold inline-flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
    active
      ? "border-teal-600 text-teal-700"
      : "border-transparent text-slate-500 hover:text-slate-800"
  }`;

export function AppointmentBucketTabs({
  bucket,
  counts,
  onChange,
}: AppointmentBucketTabsProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";

  return (
    <div
      role="tablist"
      aria-label={vi ? "Trạng thái lịch hẹn" : "Appointment status"}
      className="mb-3 flex flex-wrap items-center gap-1 border-b border-slate-200"
    >
      {APPOINTMENT_BUCKETS.map((item) => {
        const active = item.id === bucket;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={bucketButtonClass(active)}
          >
            <span>{vi ? item.vi : item.en}</span>
            {counts && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                  active ? "bg-teal-50 text-teal-700" : "bg-slate-100 text-slate-600"
                }`}
              >
                {bucketCount(counts, item.id).toLocaleString(
                  vi ? "vi-VN" : "en-US",
                )}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
