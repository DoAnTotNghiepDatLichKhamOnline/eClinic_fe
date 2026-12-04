import { useState } from "react";
import { Loader2, Search, UserCheck, X } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatFullDate } from "@/utils/dateFormatting";
import type { HoSoBenhNhanQuanTriResponse } from "@/types/booking.type";
import { SEX_LABELS } from "../../appointmentLabels";
import { useExistingPatientSearch } from "../../hooks/useExistingPatientSearch";

interface ExistingPatientPickerProps {
  selected: HoSoBenhNhanQuanTriResponse | null;
  onPick: (profile: HoSoBenhNhanQuanTriResponse) => void;
  /** Drops the selection only; the filled fields stay as they are. */
  onClear: () => void;
}

/**
 * "Find an existing patient" for the counter booking: search by name, phone, CCCD or patient code, show
 * the candidates (two people can share a name), and fill the form only when the admin picks one.
 */
export function ExistingPatientPicker({ selected, onPick, onClear }: ExistingPatientPickerProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [term, setTerm] = useState("");
  const search = useExistingPatientSearch(term);
  const showResults = Boolean(search.searchedTerm) && !search.isTyping;

  const pick = (profile: HoSoBenhNhanQuanTriResponse) => {
    onPick(profile);
    setTerm("");
  };

  const renderResults = () => {
    if (search.isLoading) {
      return (
        <p className="px-3 py-2 text-xs text-slate-500" aria-live="polite">
          <Loader2 className="inline-block w-3.5 h-3.5 mr-1 animate-spin" />
          {vi ? "Đang tìm..." : "Searching..."}
        </p>
      );
    }
    if (search.isError) {
      return (
        <p role="alert" className="px-3 py-2 text-xs text-rose-700">
          {vi ? "Không tìm được hồ sơ. " : "The search failed. "}
          <button type="button" onClick={search.retry} className="font-semibold underline cursor-pointer">
            {vi ? "Thử lại" : "Retry"}
          </button>
        </p>
      );
    }
    if (search.candidates.length === 0) {
      return (
        <p className="px-3 py-2 text-xs text-slate-500" aria-live="polite">
          {vi
            ? "Không tìm thấy — nhập thông tin bệnh nhân mới bên dưới."
            : "Not found — enter a new patient below."}
        </p>
      );
    }
    return (
      <>
        <ul aria-label={vi ? "Hồ sơ tìm thấy" : "Matching profiles"} className="max-h-56 overflow-y-auto divide-y divide-slate-100">
          {search.candidates.map((profile) => (
            <li key={profile.id}>
              <button
                type="button"
                onClick={() => pick(profile)}
                className="w-full px-3 py-2 text-left text-xs hover:bg-teal-50 focus:bg-teal-50 focus:outline-none cursor-pointer"
              >
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <strong className="text-slate-900">{profile.hoTen ?? "—"}</strong>
                  {profile.maNguoiBenh && (
                    <span className="font-mono text-[11px] text-slate-500">{profile.maNguoiBenh}</span>
                  )}
                </span>
                <span className="mt-0.5 block text-slate-600">
                  {formatFullDate(profile.ngaySinh, lang)}
                  {profile.gioiTinh && ` · ${vi ? SEX_LABELS[profile.gioiTinh].vi : SEX_LABELS[profile.gioiTinh].en}`}
                  {` · ${profile.soDienThoai ?? "—"}`}
                  {profile.cccdChe && ` · CCCD ${profile.cccdChe}`}
                </span>
                {profile.diaChi && (
                  <span className="block truncate text-slate-500" title={profile.diaChi}>
                    {profile.diaChi}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
        {search.total > search.candidates.length && (
          <p className="px-3 py-1.5 text-[11px] text-slate-500 border-t border-slate-100">
            {vi
              ? `Có ${search.total} hồ sơ khớp, đang hiện ${search.candidates.length}. Gõ cụ thể hơn để thu hẹp.`
              : `${search.total} profiles match, showing ${search.candidates.length}. Type more to narrow it down.`}
          </p>
        )}
      </>
    );
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2">
      <label htmlFor="book-existing-patient" className="block text-xs font-semibold text-slate-700">
        {vi ? "Tìm bệnh nhân đã có" : "Find an existing patient"}
        <span className="ml-1 font-normal text-slate-500">
          {vi ? "(họ tên, SĐT, CCCD hoặc mã BN)" : "(name, phone, CCCD or patient code)"}
        </span>
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 w-3.5 h-3.5 -translate-y-1/2 text-slate-400" />
        <input
          id="book-existing-patient"
          type="search"
          value={term}
          autoComplete="off"
          onChange={(e) => setTerm(e.target.value)}
          // Enter must not submit the booking form; the admin picks a row instead.
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
          placeholder={vi ? "VD: Nguyễn Văn A, 0912345678, 0790..." : "e.g. John Doe, 0912345678"}
          className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
        />
      </div>

      {showResults && (
        <div className="rounded-lg border border-slate-200 bg-white">{renderResults()}</div>
      )}

      {selected && (
        <p className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-[11px] font-semibold text-teal-900">
          <UserCheck className="w-3.5 h-3.5" />
          {vi ? "Đã chọn hồ sơ:" : "Profile selected:"} {selected.hoTen}
          {selected.maNguoiBenh && <span className="font-mono">· {selected.maNguoiBenh}</span>}
          <span aria-hidden="true">—</span>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-0.5 underline cursor-pointer hover:text-teal-700"
          >
            <X className="w-3 h-3" />
            {vi ? "Bỏ chọn" : "Deselect"}
          </button>
        </p>
      )}
    </div>
  );
}
