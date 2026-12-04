import type { ReactNode } from "react";
import { Building2, Calendar, Clock, Loader2 } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { DateField } from "@/shared/components/ui/DateField";
import { formatFullDate } from "@/utils/dateFormatting";
import type { CaLamViecResponse } from "@/types/booking.type";
import { TimeSlotButtons } from "../appointments/TimeSlotButtons";
import type { BookOnBehalfForm } from "../../hooks/useBookOnBehalfForm";

interface BookOnBehalfShiftSectionProps {
  form: BookOnBehalfForm;
  /** A shift chosen before opening (from the schedule): shown pinned, not as a picker. */
  initialShift?: CaLamViecResponse | null;
}

const labelClass = "block text-xs font-semibold text-slate-700 mb-1";

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-1 text-[11px] text-rose-600 font-medium">
      {message}
    </p>
  ) : null;
}

/** Step 1 of the counter booking: exam date, shift, then one of the shift's one-hour slots. */
export function BookOnBehalfShiftSection({ form, initialShift }: BookOnBehalfShiftSectionProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { activeShift, shifts, shiftsQuery, slotsQuery, shiftSlots, errors } = form;

  const renderShiftPicker = () => {
    if (shiftsQuery.isLoading) {
      return (
        <div className="p-3 text-xs text-slate-400 text-center">
          <Loader2 className="w-4 h-4 animate-spin inline-block mr-1" />
          {vi ? "Đang tải ca khám..." : "Loading shifts..."}
        </div>
      );
    }
    if (shiftsQuery.isError) {
      return (
        <p role="alert" className="p-3 bg-rose-50 rounded-lg border border-rose-200 text-xs text-rose-700">
          {vi ? "Không tải được ca khám. " : "Could not load shifts. "}
          <button
            type="button"
            onClick={() => void shiftsQuery.refetch()}
            className="font-semibold underline cursor-pointer"
          >
            {vi ? "Thử lại" : "Retry"}
          </button>
        </p>
      );
    }
    if (shifts.length === 0) {
      return (
        <p className="p-3 bg-white rounded-lg border border-dashed border-slate-200 text-center text-xs text-slate-500">
          {vi
            ? "Không có ca khám nào còn mở trong ngày đã chọn."
            : "No available shifts for selected date."}
        </p>
      );
    }
    return (
      <select
        id="book-on-behalf-shift"
        value={activeShift?.idLichLamViec ?? ""}
        onChange={(e) => form.selectShift(e.target.value ? Number(e.target.value) : null)}
        aria-invalid={Boolean(errors.shift)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
      >
        <option value="">{vi ? "-- Chọn ca khám --" : "-- Select a shift --"}</option>
        {shifts.map((s) => (
          <option key={s.idLichLamViec} value={s.idLichLamViec}>
            {s.gioBatDau?.slice(0, 5)} - {s.gioKetThuc?.slice(0, 5)} · {s.bacSi.hoTen} ·{" "}
            {s.phongKham.tenPhong} ({vi ? "Còn: " : "Slots: "} {s.soLuotConTrong})
          </option>
        ))}
      </select>
    );
  };

  const renderSlots = () => {
    if (!activeShift) return null;
    let body: ReactNode;
    if (slotsQuery.isLoading) {
      body = (
        <div className="flex gap-1.5" aria-busy="true">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-8 w-28 animate-pulse rounded-lg bg-slate-200" />
          ))}
        </div>
      );
    } else if (slotsQuery.isError) {
      body = (
        <p role="alert" className="text-xs text-rose-700">
          {vi ? "Không tải được khung giờ. " : "Could not load time slots. "}
          <button
            type="button"
            onClick={() => void slotsQuery.refetch()}
            className="font-semibold underline cursor-pointer"
          >
            {vi ? "Thử lại" : "Retry"}
          </button>
        </p>
      );
    } else if (shiftSlots.length === 0) {
      body = (
        <p className="text-xs text-slate-500">
          {vi
            ? "Ca này không còn khung giờ nhận đặt lịch."
            : "This shift has no bookable time slots left."}
        </p>
      );
    } else {
      body = (
        <TimeSlotButtons slots={shiftSlots} selected={form.slot} onSelect={form.selectSlot} />
      );
    }
    return (
      <fieldset>
        <legend className={labelClass}>
          {vi ? "Khung giờ khám" : "Time slot"} <span className="text-rose-500">*</span>
        </legend>
        {body}
        <FieldError message={errors.slot} />
      </fieldset>
    );
  };

  return (
    <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-900 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-teal-700" />
          {vi ? "1. Thông tin Ca khám" : "1. Shift Selection"}
        </span>
        {initialShift && (
          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-bold text-teal-800">
            {vi ? "Đã ghim ca chọn trước" : "Pre-selected Shift"}
          </span>
        )}
      </div>

      {initialShift ? (
        <div className="rounded-lg bg-white p-3 border border-teal-200 text-xs text-slate-700 space-y-1">
          <p className="font-bold text-slate-900 text-sm">{initialShift.bacSi.hoTen}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3 text-teal-600" />
              {formatFullDate(initialShift.ngay, lang)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-teal-600" />
              {initialShift.gioBatDau?.slice(0, 5)} - {initialShift.gioKetThuc?.slice(0, 5)}
            </span>
            <span className="flex items-center gap-1">
              <Building2 className="w-3 h-3 text-teal-600" />
              {initialShift.phongKham.tenPhong}
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="book-on-behalf-date" className={labelClass}>
                {vi ? "Ngày khám" : "Date"}
              </label>
              <DateField
                id="book-on-behalf-date"
                value={form.examDate}
                min={form.today}
                allowClear={false}
                onChange={(date) => date && form.selectDate(date)}
                className="w-full"
              />
            </div>
          </div>
          <div>
            <label htmlFor="book-on-behalf-shift" className={labelClass}>
              {vi ? "Chọn Ca khám" : "Select Shift"} <span className="text-rose-500">*</span>
            </label>
            {renderShiftPicker()}
            <FieldError message={errors.shift} />
          </div>
        </div>
      )}

      {renderSlots()}
    </div>
  );
}
