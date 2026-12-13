import { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { DateField } from "@/shared/components/ui/DateField";
import type { BacSiQuanTriResponse, ChuyenKhoaResponse } from "@/types/catalog.type";
import type { ReviewFilters, ReviewPeriod } from "../../hooks/useReviewFilters";
import { FOLLOW_UP_LABELS, FOLLOW_UP_STATUSES } from "../../reviewLabels";
import styles from "../../../AdminDashboardPage.module.css";

interface ReviewFilterBarProps {
  filters: ReviewFilters;
  doctors: BacSiQuanTriResponse[];
  specialties: ChuyenKhoaResponse[];
  vi: boolean;
}

const SEARCH_DEBOUNCE_MS = 400;

/** One flat row in the Bác sĩ tab's style: search, specialty, doctor, stars, visibility, follow-up, period. */
export function ReviewFilterBar({ filters, doctors, specialties, vi }: ReviewFilterBarProps) {
  const {
    q,
    doctorId,
    specialtyId,
    stars,
    visibility,
    followUp,
    period,
    from,
    to,
    rangeError,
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

  const visibleDoctors = useMemo(
    () =>
      doctors
        .filter((doctor) => !specialtyId || doctor.idChuyenKhoa === specialtyId)
        .sort((a, b) => a.hoTen.localeCompare(b.hoTen, vi ? "vi" : "en")),
    [doctors, specialtyId, vi],
  );

  const handleSpecialtyChange = (value: string) => {
    const nextId = value ? Number(value) : undefined;
    const selectedDoctor = doctors.find((doctor) => doctor.id === doctorId);
    const keepsDoctor = !nextId || !selectedDoctor || selectedDoctor.idChuyenKhoa === nextId;
    setFilters(
      keepsDoctor
        ? { rspecialty: value || undefined }
        : { rspecialty: value, rdoctor: undefined },
    );
  };

  const periods: { id: ReviewPeriod; label: string }[] = [
    { id: "all", label: vi ? "Mọi thời gian" : "All time" },
    { id: "7d", label: vi ? "7 ngày qua" : "Last 7 days" },
    { id: "30d", label: vi ? "30 ngày qua" : "Last 30 days" },
    { id: "custom", label: vi ? "Tùy chọn" : "Custom" },
  ];

  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          className={styles.searchInput}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={
            vi
              ? "Tìm theo nhận xét, tên bệnh nhân, mã lịch hẹn..."
              : "Search comment, patient name, appointment code..."
          }
          aria-label={vi ? "Tìm đánh giá" : "Search reviews"}
          maxLength={100}
        />
        <select
          className={styles.filterSelect}
          value={specialtyId ?? ""}
          onChange={(event) => handleSpecialtyChange(event.target.value)}
          aria-label={vi ? "Chuyên khoa" : "Specialty"}
        >
          <option value="">{vi ? "Mọi chuyên khoa" : "All specialties"}</option>
          {specialties.map((specialty) => (
            <option key={specialty.id} value={specialty.id}>
              {vi
                ? specialty.tenChuyenKhoa
                : (specialty.tenChuyenKhoaEn ?? specialty.tenChuyenKhoa)}
            </option>
          ))}
        </select>
        <select
          className={styles.filterSelect}
          value={doctorId ?? ""}
          onChange={(event) => setFilter("rdoctor", event.target.value || undefined)}
          aria-label={vi ? "Bác sĩ" : "Doctor"}
        >
          <option value="">{vi ? "Mọi bác sĩ" : "All doctors"}</option>
          {visibleDoctors.map((doctor) => (
            <option key={doctor.id} value={doctor.id}>
              {`${doctor.hoTen} (${doctor.maBacSi})`}
              {doctor.trangThai === "NGUNG_CONG_TAC"
                ? vi
                  ? " · ngừng công tác"
                  : " · inactive"
                : ""}
            </option>
          ))}
        </select>
        <select
          className={styles.filterSelect}
          value={stars ?? ""}
          onChange={(event) => setFilter("rstars", event.target.value || undefined)}
          aria-label={vi ? "Mức sao" : "Star rating"}
        >
          <option value="">{vi ? "Mọi mức sao" : "All ratings"}</option>
          {[5, 4, 3, 2, 1].map((level) => (
            <option key={level} value={level}>
              {vi ? `${level} sao` : `${level} star${level > 1 ? "s" : ""}`}
            </option>
          ))}
          <option value="low">{vi ? "1–2 sao (thấp)" : "1–2 stars (low)"}</option>
        </select>
        <select
          className={styles.filterSelect}
          value={visibility ?? ""}
          onChange={(event) => setFilter("rvisibility", event.target.value || undefined)}
          aria-label={vi ? "Hiển thị" : "Visibility"}
        >
          <option value="">{vi ? "Mọi trạng thái hiển thị" : "Any visibility"}</option>
          <option value="shown">{vi ? "Đang hiển thị" : "Visible"}</option>
          <option value="hidden">{vi ? "Đã ẩn" : "Hidden"}</option>
        </select>
        <select
          className={styles.filterSelect}
          value={followUp ?? ""}
          onChange={(event) => setFilter("rfollow", event.target.value || undefined)}
          aria-label={vi ? "Theo dõi xử lý" : "Follow-up"}
          title={vi ? "Chỉ áp dụng cho đánh giá 1–2 sao" : "Applies to 1–2 star reviews only"}
        >
          <option value="">{vi ? "Mọi trạng thái xử lý" : "Any follow-up"}</option>
          {FOLLOW_UP_STATUSES.map((status) => (
            <option key={status} value={status}>
              {vi ? FOLLOW_UP_LABELS[status].vi : FOLLOW_UP_LABELS[status].en}
            </option>
          ))}
        </select>
        <select
          className={styles.filterSelect}
          value={period}
          onChange={(event) =>
            event.target.value === "custom"
              ? setCustomRange(from ?? "", to ?? "")
              : setFilter("rperiod", event.target.value === "all" ? undefined : event.target.value)
          }
          aria-label={vi ? "Thời gian đánh giá" : "Review date"}
        >
          {periods.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        {period === "custom" && (
          <>
            <label className="inline-flex items-center gap-1.5 text-sm text-slate-600">
              <span>{vi ? "Từ ngày" : "From"}</span>
              <DateField
                size="large"
                value={from ?? ""}
                onChange={(value) => setCustomRange(value, to ?? "")}
                invalid={rangeError !== null}
                className="w-40"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 text-sm text-slate-600">
              <span>{vi ? "Đến ngày" : "To"}</span>
              <DateField
                size="large"
                value={to ?? ""}
                onChange={(value) => setCustomRange(from ?? "", value)}
                invalid={rangeError !== null}
                className="w-40"
              />
            </label>
          </>
        )}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-1 text-sm font-semibold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>{vi ? "Đặt lại bộ lọc" : "Reset filters"}</span>
          </button>
        )}
      </div>
      {period === "custom" && rangeError && (
        <p role="alert" className="mt-1.5 text-xs text-rose-700">
          {rangeError}
        </p>
      )}
    </div>
  );
}
