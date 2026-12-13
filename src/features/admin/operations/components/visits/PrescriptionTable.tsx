import { useLanguage } from "@/shared/context/LanguageContext";
import type { DongThuocChiTiet } from "@/types/consultation.type";
import { NotRecorded, RecordedNone } from "./RecordEmpty";

const EMPTY = "—";
const show = (value: string | number | null | undefined) =>
  value == null || value === "" ? EMPTY : value;

/** Read-only prescription: #, drug and strength, dose, frequency, days, quantity, notes. */
export function PrescriptionTable({
  donThuoc,
}: {
  donThuoc: DongThuocChiTiet[] | null | undefined;
}) {
  const { lang } = useLanguage();
  const vi = lang === "vi";

  if (donThuoc == null) return <NotRecorded />;
  if (donThuoc.length === 0) {
    return <RecordedNone vi="Không kê đơn" en="No prescription" />;
  }

  const headers = [
    { label: "#", numeric: true },
    { label: vi ? "Thuốc & hàm lượng" : "Drug & strength" },
    { label: vi ? "Liều dùng" : "Dose" },
    { label: vi ? "Số lần/ngày" : "Times/day", numeric: true },
    { label: vi ? "Số ngày" : "Days", numeric: true },
    { label: vi ? "Số lượng" : "Quantity", numeric: true },
    { label: vi ? "Ghi chú" : "Notes" },
  ];

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-slate-50 text-xs text-slate-600">
          <tr>
            {headers.map((header) => (
              <th
                key={header.label}
                scope="col"
                className={`px-3 py-2 font-semibold ${header.numeric ? "text-right" : "text-left"}`}
              >
                {header.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-800">
          {donThuoc.map((line, index) => (
            <tr key={`${line.idThuoc}-${index}`}>
              <td className="px-3 py-2 text-right tabular-nums text-slate-500">
                {index + 1}
              </td>
              <td className="px-3 py-2">
                <span className="font-semibold">{line.tenThuoc}</span>
                {line.hamLuong && <span> {line.hamLuong}</span>}
                {line.hoatChat && (
                  <span className="block text-xs text-slate-500">{line.hoatChat}</span>
                )}
              </td>
              <td className="px-3 py-2">{show(line.lieuDung)}</td>
              <td className="px-3 py-2 text-right tabular-nums">
                {show(line.soLanMoiNgay)}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">
                {show(line.soNgayDung)}
              </td>
              <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                {line.soLuong == null ? EMPTY : `${line.soLuong} ${line.donVi ?? ""}`.trim()}
              </td>
              <td className="px-3 py-2">{show(line.ghiChuSuDung)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
