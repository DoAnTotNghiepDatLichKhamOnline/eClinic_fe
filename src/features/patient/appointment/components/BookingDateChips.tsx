import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import type { Lang } from "@/types/i18n";
import type { BookingDay } from "../appointment.utils";

const PAGE_SIZE = 7;

interface BookingDateChipsProps {
  lang: Lang;
  days: BookingDay[];
  selectedDate: string;
  holidays: Map<string, string>;
  availableDates: Map<string, number>;
  loading: boolean;
  // Đổi (bác sĩ/chuyên khoa) thì quay về trang đầu, hoặc trang có ngày đang chọn
  resetKey: string;
  // Số ngày được đặt trước tối đa, cho câu thông báo khi không còn ngày trống
  windowDays?: number;
  onSelect: (dateStr: string) => void;
}

export function BookingDateChips({
  lang,
  days,
  selectedDate,
  holidays,
  availableDates,
  loading,
  resetKey,
  windowDays,
  onSelect,
}: BookingDateChipsProps) {
  // Trang người dùng tự chuyển bằng mũi tên; chỉ giữ khi bác sĩ/chuyên khoa/ngày chọn chưa đổi.
  // Đổi một trong ba thì về trang chứa ngày đang chọn (hoặc trang đầu), không cần effect.
  const [pageNav, setPageNav] = useState<{ anchor: string; page: number } | null>(null);
  const anchor = `${resetKey}|${selectedDate}`;
  const pageCount = Math.max(1, Math.ceil(days.length / PAGE_SIZE));
  const selectedIndex = days.findIndex((day) => day.dateStr === selectedDate);
  const autoPage = selectedIndex >= 0 ? Math.floor(selectedIndex / PAGE_SIZE) : 0;
  const page = Math.min(
    pageNav?.anchor === anchor ? pageNav.page : autoPage,
    pageCount - 1,
  );
  const pageDays = days.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  if (loading) {
    return (
      <div className="mb-4 flex h-[74px] items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin text-navy" />
        {lang === "vi" ? "Đang tải ngày còn chỗ..." : "Loading available dates..."}
      </div>
    );
  }

  if (days.length === 0) {
    return (
      <p className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
        {lang === "vi"
          ? `Không còn ngày trống trong ${
              windowDays ? `${windowDays} ngày tới` : "thời gian được đặt trước"
            }. Vui lòng chọn bác sĩ khác hoặc quay lại sau.`
          : `No open dates ${
              windowDays ? `in the next ${windowDays} days` : "in the booking window"
            }. Try another doctor or check back later.`}
      </p>
    );
  }

  const arrowClass =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-600 hover:text-emerald-800 disabled:cursor-not-allowed disabled:border-slate-100 disabled:text-slate-300 disabled:hover:border-slate-100 disabled:hover:text-slate-300";
  const earlierLabel = lang === "vi" ? "Ngày trước" : "Earlier dates";
  const laterLabel = lang === "vi" ? "Ngày sau" : "Later dates";

  return (
    <div className="mb-4 flex items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        aria-label={earlierLabel}
        title={earlierLabel}
        disabled={page === 0}
        onClick={() => setPageNav({ anchor, page: page - 1 })}
        className={arrowClass}
      >
        <ChevronLeft size={18} />
      </button>

      <div className="grid min-w-0 flex-1 grid-cols-3 gap-2 sm:grid-cols-7">
        {pageDays.map((item) => {
          const isSelected = selectedDate === item.dateStr;
          const isHoliday = holidays.has(item.dateStr);
          const remaining = availableDates.get(item.dateStr);

          return (
            <button
              key={item.dateStr}
              type="button"
              disabled={isHoliday}
              onClick={() => onSelect(item.dateStr)}
              className={`flex flex-col items-center py-2.5 px-1.5 rounded-xl text-center transition-all ${
                isSelected
                  ? "border-2 border-emerald-800 bg-white text-slate-900 shadow-sm ring-2 ring-emerald-600/20"
                  : isHoliday
                    ? "border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                    : "border border-slate-200 bg-white hover:border-emerald-600 hover:bg-white text-slate-800"
              }`}
            >
              <span
                className={`text-xs ${
                  isSelected ? "font-bold text-emerald-800" : "font-semibold text-slate-500"
                }`}
              >
                {lang === "vi" ? item.dayNameVi : item.dayNameEn}
              </span>
              <span className="text-base font-extrabold mt-0.5 text-slate-900">
                {item.displayDate}
              </span>
              <span
                className={`text-[10px] mt-1 px-1.5 py-0.5 rounded font-semibold ${
                  isSelected
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {isHoliday
                  ? lang === "vi"
                    ? "Ngày nghỉ"
                    : "Closed"
                  : remaining !== undefined
                    ? lang === "vi"
                      ? `Còn ${remaining} chỗ`
                      : `${remaining} left`
                    : lang === "vi"
                      ? "Xem ca"
                      : "View"}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        aria-label={laterLabel}
        title={laterLabel}
        disabled={page >= pageCount - 1}
        onClick={() => setPageNav({ anchor, page: page + 1 })}
        className={arrowClass}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
