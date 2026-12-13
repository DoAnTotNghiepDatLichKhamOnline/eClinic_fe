import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Calendar, ChevronDown, ChevronRight, ClipboardList, Search, Stethoscope, User } from "lucide-react";
import type { LuotKhamHoSoResponse } from "@/types/booking.type";
import type { PrintVisitData } from "@/shared/components/print/visit/printVisitData";
import { VisitRecordPrintButton } from "@/shared/components/print/visit-record/VisitRecordPrintButton";
import { formatDateTime, formatFullDate } from "@/utils/dateFormatting";
import { VisitResultDetail } from "./VisitResultDetail";

interface RecordVisitListProps {
  luotKham: LuotKhamHoSoResponse[];
  /** Lượt mở sẵn và cuộn tới (từ ?luot= hoặc link sổ khám cũ). */
  maLuotKhamChon: string | null;
  /** Dữ liệu in của các lượt (`fromHoSoNguoiBenh`), để in riêng từng lượt. */
  printVisits: PrintVisitData[] | null;
  vi: boolean;
  /** Nút thêm ở đầu dòng (giữa nút mở dòng và nút In), vd "Lịch sử sửa" của bác sĩ. */
  renderVisitActions?: (luot: LuotKhamHoSoResponse) => ReactNode;
}

/** "dd/mm/yyyy HH:mm" (vi) từ ngày "YYYY-MM-DD" và giờ "HH:mm[:ss]" của lượt khám. */
const visitTimeLabel = (luot: LuotKhamHoSoResponse, lang: "vi" | "en") =>
  luot.gioKham
    ? formatDateTime(`${luot.ngayKham.slice(0, 10)}T${luot.gioKham.slice(0, 5)}`, lang)
    : formatFullDate(luot.ngayKham, lang);

/** Các lượt đã khám của hồ sơ người bệnh, tìm theo mã lượt khám; mở 1 dòng để xem kết quả khám. */
export function RecordVisitList({
  luotKham,
  maLuotKhamChon,
  printVisits,
  vi,
  renderVisitActions,
}: RecordVisitListProps) {
  const lang = vi ? "vi" : "en";
  const printByCode = useMemo(
    () => new Map((printVisits ?? []).map((visit) => [visit.visit.maLuotKham?.toUpperCase() ?? "", visit])),
    [printVisits],
  );
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(maLuotKhamChon ? [maLuotKhamChon.toUpperCase()] : []),
  );
  const selectedRef = useRef<HTMLLIElement | null>(null);

  // Cuộn tới lượt được chọn sẵn một lần khi danh sách hiện ra
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    return q ? luotKham.filter((luot) => luot.maLuotKham.toUpperCase().includes(q)) : luotKham;
  }, [luotKham, query]);

  const toggle = (ma: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(ma)) next.delete(ma);
      else next.add(ma);
      return next;
    });

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <ClipboardList size={18} className="text-emerald-700" />
          <h3 className="text-base font-bold text-slate-900">
            {vi ? `Các lượt khám (${luotKham.length})` : `Visits (${luotKham.length})`}
          </h3>
        </div>
        <div className="relative w-full sm:w-64 print:hidden">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={vi ? "Tìm theo mã lượt khám (LK-…)" : "Search by examination code (LK-…)"}
            aria-label={vi ? "Tìm theo mã lượt khám" : "Search by examination code"}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-hidden"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
          {luotKham.length === 0
            ? vi
              ? "Hồ sơ chưa có lượt khám nào hoàn thành."
              : "This record has no completed visits yet."
            : vi
              ? "Không có lượt khám nào khớp mã đã nhập."
              : "No visit matches this examination code."}
        </p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((luot) => {
            const ma = luot.maLuotKham.toUpperCase();
            const isOpen = expanded.has(ma);
            const isSelected = maLuotKhamChon?.toUpperCase() === ma;
            const printVisit = printByCode.get(ma);
            const printName = vi ? `In lượt khám ${luot.maLuotKham}` : `Print visit ${luot.maLuotKham}`;
            return (
              <li
                key={luot.maLuotKham}
                ref={isSelected ? selectedRef : undefined}
                className={`scroll-mt-4 overflow-hidden rounded-xl border ${isSelected ? "border-emerald-300" : "border-slate-200"}`}
              >
                {/* Nút In (và nút thêm) là anh em của nút mở dòng, không lồng vào trong: bấm không mở/đóng dòng. */}
                <div className="flex items-center gap-2 bg-slate-50/80 pr-3">
                  <button
                    type="button"
                    onClick={() => toggle(ma)}
                    aria-expanded={isOpen}
                    className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3 text-left sm:gap-x-6 sm:px-4 hover:bg-slate-100/80 transition"
                  >
                    <span className="flex items-center gap-2">
                      {isOpen ? (
                        <ChevronDown size={16} className="text-slate-500" />
                      ) : (
                        <ChevronRight size={16} className="text-slate-500" />
                      )}
                      <span className="font-mono text-sm font-bold text-slate-900">{luot.maLuotKham}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-600">
                      <Calendar size={14} />
                      {visitTimeLabel(luot, lang)}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-600">
                      <Stethoscope size={14} />
                      {luot.bacSi?.hoTen}
                      <span className="font-semibold text-emerald-700">· {luot.tenChuyenKhoa}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-600">
                      <User size={14} />
                      {luot.hoTenBenhNhan}
                    </span>
                  </button>
                  {renderVisitActions?.(luot)}
                  <VisitRecordPrintButton
                    visits={printVisit ? [printVisit] : null}
                    documentTitle={`ho-so-kham-${luot.maLuotKham}`}
                    ariaLabel={printName}
                    title={printName}
                    className="inline-flex shrink-0 items-center rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-1 sm:px-2.5 print:hidden"
                    iconClassName="h-3.5 w-3.5"
                    label={<span className="hidden sm:inline">{vi ? "In" : "Print"}</span>}
                  />
                </div>
                {isOpen && (
                  <div className="border-t border-slate-200 bg-white p-3 sm:p-4">
                    {luot.ketQua ? (
                      <VisitResultDetail ketQua={luot.ketQua} vi={vi} />
                    ) : (
                      <p className="text-xs text-slate-500">
                        {vi ? "Lượt khám này chưa có kết quả khám." : "This visit has no examination result yet."}
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default RecordVisitList;
