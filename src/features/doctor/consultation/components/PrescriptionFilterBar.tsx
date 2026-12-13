import { ArrowUpDown } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { DongThuocChiTiet } from "@/types/consultation.type";

export type PrescriptionFilter = "ALL" | "BHYT" | "NON_BHYT";
export type PrescriptionSort = "DEFAULT" | "BHYT_FIRST" | "NAME_ASC";

interface PrescriptionFilterBarProps {
  rows: DongThuocChiTiet[];
  filter: PrescriptionFilter;
  onFilterChange: (filter: PrescriptionFilter) => void;
  sort: PrescriptionSort;
  onSortChange: (sort: PrescriptionSort) => void;
}

const FILTER_ACTIVE_CLASS: Record<PrescriptionFilter, string> = {
  ALL: "bg-teal-600 text-white",
  BHYT: "bg-emerald-600 text-white",
  NON_BHYT: "bg-slate-700 text-white",
};

/** Bộ lọc & sắp xếp dòng thuốc theo BHYT (chỉ ảnh hưởng hiển thị). */
export function PrescriptionFilterBar({
  rows,
  filter,
  onFilterChange,
  sort,
  onSortChange,
}: PrescriptionFilterBarProps) {
  const { lang } = useLanguage();
  const countBhyt = rows.filter((row) => row.coBaoHiem === true).length;
  const countNonBhyt = rows.filter((row) => row.coBaoHiem === false).length;

  const options: { value: PrescriptionFilter; label: string }[] = [
    { value: "ALL", label: lang === "vi" ? `Tất cả (${rows.length})` : `All (${rows.length})` },
    { value: "BHYT", label: lang === "vi" ? `BHYT (${countBhyt})` : `Covered (${countBhyt})` },
    {
      value: "NON_BHYT",
      label: lang === "vi" ? `Khác (${countNonBhyt})` : `Non-covered (${countNonBhyt})`,
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px]">
        {options.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => onFilterChange(value)}
            className={`px-2 py-1 rounded font-semibold transition ${
              filter === value ? FILTER_ACTIVE_CLASS[value] : "text-slate-600 hover:text-slate-900"
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px]">
        <ArrowUpDown size={12} className="text-slate-400" />
        <select
          aria-label={lang === "vi" ? "Sắp xếp thuốc" : "Sort medications"}
          value={sort}
          onChange={(e) => {
            const next = e.currentTarget.value;
            if (next === "DEFAULT" || next === "BHYT_FIRST" || next === "NAME_ASC") {
              onSortChange(next);
            }
          }}
          className="bg-transparent text-slate-700 font-semibold outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-teal-500"
        >
          <option value="DEFAULT">{lang === "vi" ? "Sắp xếp: Mặc định" : "Sort: Default"}</option>
          <option value="BHYT_FIRST">{lang === "vi" ? "Ưu tiên BHYT trước" : "Insurance first"}</option>
          <option value="NAME_ASC">{lang === "vi" ? "Tên thuốc (A-Z)" : "Name (A-Z)"}</option>
        </select>
      </div>
    </div>
  );
}
