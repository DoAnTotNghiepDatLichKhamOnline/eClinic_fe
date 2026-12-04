import { useState } from "react";
import { History } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatDateTimeCompact } from "@/utils/dateFormatting";
import type { LanKhamTruocItem } from "@/types/consultation.type";
import { getTimelineVisits } from "@/features/doctor/consultation/patientChart.utils";
import { TRANG_THAI_LABELS } from "@/features/doctor/consultation/appointmentStatus";

interface PreviousVisitsTimelineProps {
  visits: LanKhamTruocItem[];
  onSelect: (visit: LanKhamTruocItem) => void;
}

const COLLAPSED_COUNT = 5;
const FOCUS_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500";
const FALLBACK_STATUS_COLOR = "bg-slate-100 text-slate-600 border-slate-200";

export function PreviousVisitsTimeline({
  visits,
  onSelect,
}: PreviousVisitsTimelineProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [showAll, setShowAll] = useState(false);
  const items = getTimelineVisits(visits);
  const shown = showAll ? items : items.slice(0, COLLAPSED_COUNT);
  const n = items.length;

  return (
    <section>
      <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
        <History className="h-3.5 w-3.5 text-teal-600" aria-hidden />
        {vi ? "Các lần khám trước" : "Earlier visits"}
        <span className="ml-auto rounded-full bg-slate-100 px-2 text-[11px] font-semibold text-slate-600">
          {vi ? `${n} lượt` : `${n} ${n === 1 ? "visit" : "visits"}`}
        </span>
      </h3>

      {n === 0 ? (
        <p className="mt-1 text-xs text-slate-500">
          {vi ? "Chưa có lần khám nào trước lượt này." : "No visits before this one."}
        </p>
      ) : (
        <>
          <ol className="relative mt-2 ml-1.5 space-y-1 border-l border-slate-200">
            {shown.map((visit) => {
              const ketQua = visit.ketQua;
              const status = TRANG_THAI_LABELS[visit.trangThai] ?? {
                vi: visit.trangThai,
                en: visit.trangThai,
                color: FALLBACK_STATUS_COLOR,
              };
              return (
                <li key={visit.idLichHen} className="relative pl-3">
                  <span
                    aria-hidden
                    className={`absolute -left-[5px] top-3 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                      ketQua ? "bg-teal-500" : "bg-slate-300"
                    }`}
                  />
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => onSelect(visit)}
                    className={`w-full rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-50 ${FOCUS_CLASS}`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold tabular-nums text-slate-800">
                        {formatDateTimeCompact(visit.gioKhamDuKien)}
                      </span>
                      <span
                        className={`shrink-0 rounded border px-1.5 text-[11px] font-semibold ${status.color}`}
                      >
                        {vi ? status.vi : status.en}
                      </span>
                    </span>
                    <span className="block text-[11px] text-slate-500 break-words">
                      {vi ? "BS." : "Dr."} {visit.bacSi.hoTen} · {visit.tenChuyenKhoa}
                    </span>
                    {ketQua ? (
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-slate-700 line-clamp-2 break-words">
                          {ketQua.chanDoan}
                        </span>
                        {ketQua.icdChinh && (
                          <span className="rounded border border-slate-200 bg-white px-1.5 font-mono text-[11px] text-slate-600">
                            {ketQua.icdChinh.ma}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="mt-0.5 block text-[11px] italic text-slate-500">
                        {vi ? "Chưa có kết quả khám" : "No result recorded"}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>

          {n > COLLAPSED_COUNT && (
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => setShowAll((value) => !value)}
              className={`mt-1 rounded text-xs font-semibold text-teal-700 hover:text-teal-800 ${FOCUS_CLASS}`}
            >
              {showAll
                ? vi ? "Thu gọn" : "Show less"
                : vi ? `Xem tất cả ${n} lần khám` : `Show all ${n} visits`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
