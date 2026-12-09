import { Calendar, CheckCircle2, ClipboardList, User } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { HoSoNguoiBenhTomTatResponse } from "@/types/booking.type";
import { formatFullDate } from "@/utils/dateFormatting";

interface RecordSummaryCardProps {
  tomTat: HoSoNguoiBenhTomTatResponse;
}

/** Thẻ tóm tắt hồ sơ người bệnh: mã người bệnh, tên che, số lượt đã khám, lần khám gần nhất. */
export function RecordSummaryCard({ tomTat }: RecordSummaryCardProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {vi ? "Mã người bệnh" : "Patient Record Code"}
          </span>
          <p className="text-lg font-mono font-black text-slate-900">{tomTat.maNguoiBenh}</p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          <CheckCircle2 size={13} />
          {tomTat.soLuotKham > 0
            ? vi ? "Đã có kết quả khám" : "Results Available"
            : vi ? "Chưa có lượt khám" : "No visits yet"}
        </span>
      </div>

      <div className="p-4 sm:p-6 grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
            <User size={20} />
          </div>
          <div>
            <span className="text-xs text-slate-500">{vi ? "Người bệnh" : "Patient"}</span>
            <p className="text-sm font-bold text-slate-900">{tomTat.hoTenChe}</p>
            <p className="text-xs text-slate-500">
              {vi ? "Năm sinh" : "Birth year"}: {tomTat.namSinh ?? "—"}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
            <ClipboardList size={20} />
          </div>
          <div>
            <span className="text-xs text-slate-500">{vi ? "Số lượt đã khám" : "Completed visits"}</span>
            <p className="text-sm font-bold text-slate-900">{tomTat.soLuotKham}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
            <Calendar size={20} />
          </div>
          <div>
            <span className="text-xs text-slate-500">{vi ? "Lần khám gần nhất" : "Last visit"}</span>
            <p className="text-sm font-bold text-slate-900">{formatFullDate(tomTat.ngayKhamGanNhat, lang)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RecordSummaryCard;
