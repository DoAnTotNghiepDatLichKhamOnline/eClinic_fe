import { useEffect, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { DateField } from "@/shared/components/ui/DateField";
import type { BacSiLuaChonResponse, ChuyenKhoaResponse } from "@/types/catalog.type";
import type { KenhDatLich } from "@/types/common.type";
import { CHANNEL_LABELS } from "../../appointmentLabels";
import type {
  AppointmentListFilters,
  AppointmentRange,
} from "../../hooks/useAppointmentListFilters";

interface AppointmentFilterBarProps {
  filters: AppointmentListFilters;
  doctors: BacSiLuaChonResponse[];
  specialties: ChuyenKhoaResponse[];
}

const SEARCH_DEBOUNCE_MS = 400;

const controlClass =
  "rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none";
const labelClass = "flex flex-col gap-1 text-slate-700 font-medium";

const presetClass = (active: boolean) =>
  `rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
    active
      ? "border-teal-600 bg-teal-600 text-white"
      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
  }`;

export function AppointmentFilterBar({
  filters,
  doctors,
  specialties,
}: AppointmentFilterBarProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const {
    q,
    range,
    from,
    to,
    dateRange,
    rangeError,
    doctorId,
    specialtyId,
    channel,
    hasActiveFilters,
    setFilter,
    setFilters,
    setCustomRange,
    setSearch,
    resetFilters,
  } = filters;

  const [input, setInput] = useState(q);

  // Follow the URL (Back, reset) without clobbering what is being typed.
  useEffect(() => {
    setInput((current) => (current.trim() === q ? current : q));
  }, [q]);

  useEffect(() => {
    const trimmed = input.trim();
    if (trimmed === q) return;
    const timer = window.setTimeout(() => setSearch(trimmed), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [input, q, setSearch]);

  const presets: { id: AppointmentRange; label: string }[] = [
    { id: "today", label: vi ? "Hôm nay" : "Today" },
    { id: "next7", label: vi ? "7 ngày tới" : "Next 7 days" },
    { id: "last7", label: vi ? "7 ngày qua" : "Last 7 days" },
    { id: "month", label: vi ? "Tháng này" : "This month" },
    { id: "custom", label: vi ? "Tùy chọn" : "Custom" },
  ];

  const handlePreset = (id: AppointmentRange) => {
    if (id === range) return;
    if (id === "custom") {
      setCustomRange(dateRange?.tuNgay ?? "", dateRange?.denNgay ?? "");
      return;
    }
    setFilter("range", id);
  };

  const visibleDoctors = specialtyId
    ? doctors.filter((doctor) => doctor.idChuyenKhoa === specialtyId)
    : doctors;

  const handleSpecialtyChange = (value: string) => {
    const nextId = value ? Number(value) : undefined;
    const selectedDoctor = doctors.find((doctor) => doctor.id === doctorId);
    const keepsDoctor =
      !nextId || !selectedDoctor || selectedDoctor.idChuyenKhoa === nextId;
    setFilters(
      keepsDoctor
        ? { specialty: value || undefined }
        : { specialty: value, doctor: undefined },
    );
  };

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 text-xs">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <label className={`${labelClass} sm:col-span-2 lg:col-span-1`}>
          <span>{vi ? "Tìm kiếm" : "Search"}</span>
          <span className="relative">
            <Search
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                vi
                  ? "Tên, SĐT, email, CCCD hoặc mã ECL-…"
                  : "Name, phone, email, ID no. or ECL-… code"
              }
              className={`${controlClass} w-full pl-8`}
            />
          </span>
        </label>
        <label className={labelClass}>
          <span>{vi ? "Chuyên khoa" : "Specialty"}</span>
          <select
            value={specialtyId ?? ""}
            onChange={(e) => handleSpecialtyChange(e.target.value)}
            className={controlClass}
          >
            <option value="">
              {vi ? "Tất cả chuyên khoa" : "All specialties"}
            </option>
            {specialties.map((specialty) => (
              <option key={specialty.id} value={specialty.id}>
                {vi
                  ? specialty.tenChuyenKhoa
                  : (specialty.tenChuyenKhoaEn ?? specialty.tenChuyenKhoa)}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          <span>{vi ? "Bác sĩ" : "Doctor"}</span>
          <select
            value={doctorId ?? ""}
            onChange={(e) => setFilter("doctor", e.target.value || undefined)}
            className={controlClass}
          >
            <option value="">{vi ? "Tất cả bác sĩ" : "All doctors"}</option>
            {visibleDoctors.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.hoTen}
                {specialtyId ? "" : ` (${doctor.tenChuyenKhoa})`}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          <span>{vi ? "Kênh đặt" : "Booking channel"}</span>
          <select
            value={channel ?? ""}
            onChange={(e) => setFilter("channel", e.target.value || undefined)}
            className={controlClass}
          >
            <option value="">{vi ? "Tất cả kênh" : "All channels"}</option>
            {(Object.keys(CHANNEL_LABELS) as KenhDatLich[]).map((key) => (
              <option key={key} value={key}>
                {vi ? CHANNEL_LABELS[key].vi : CHANNEL_LABELS[key].en}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <div
            role="group"
            aria-label={vi ? "Khoảng thời gian" : "Date range"}
            className="flex flex-wrap items-center gap-1.5"
          >
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={range === preset.id}
                onClick={() => handlePreset(preset.id)}
                className={presetClass(range === preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          {range === "custom" && (
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap gap-2.5">
                <label className={labelClass}>
                  <span>{vi ? "Từ ngày" : "From date"}</span>
                  <DateField
                    size="small"
                    value={from ?? ""}
                    onChange={(value) => setCustomRange(value, to ?? "")}
                    className="w-36"
                  />
                </label>
                <label className={labelClass}>
                  <span>{vi ? "Đến ngày" : "To date"}</span>
                  <DateField
                    size="small"
                    value={to ?? ""}
                    onChange={(value) => setCustomRange(from ?? "", value)}
                    className="w-36"
                  />
                </label>
              </div>
              {rangeError && (
                <p role="alert" className="text-xs text-rose-700">
                  {rangeError}
                </p>
              )}
            </div>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer lg:self-auto"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>{vi ? "Đặt lại bộ lọc" : "Reset filters"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
