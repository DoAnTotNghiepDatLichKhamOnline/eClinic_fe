import { Activity, Clock, Pill, Stethoscope } from "lucide-react";
import type { KetQuaKhamResponse } from "@/types/booking.type";
import { formatFullDate } from "@/utils/dateFormatting";

type Thuoc = NonNullable<KetQuaKhamResponse["donThuoc"]>[number];

interface VisitResultDetailProps {
  ketQua: KetQuaKhamResponse;
  vi: boolean;
}

const renderMeta = (thuoc: Thuoc) =>
  [thuoc.hoatChat, thuoc.hamLuong, thuoc.duongDung].filter(Boolean).join(" · ");
const renderQuantity = (thuoc: Thuoc) => (
  <>
    {thuoc.soLuong} {thuoc.donVi || thuoc.donViTinh}
  </>
);

/** Kết quả khám của 1 lượt: sinh hiệu, khám lâm sàng, chẩn đoán, lời dặn và đơn thuốc. */
export function VisitResultDetail({ ketQua, vi }: VisitResultDetailProps) {
  // Nhãn cột đơn thuốc, dùng chung cho tiêu đề bảng (desktop) và thẻ thuốc (điện thoại).
  const rxLabels = {
    medication: vi ? "Tên thuốc / Hoạt chất" : "Medication",
    quantity: vi ? "Số lượng" : "Quantity",
    directions: vi ? "Cách dùng" : "Directions",
  };

  return (
    <div className="space-y-6">
      {/* Vitals & Clinical Examination */}
      {ketQua.sinhHieu && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Activity size={18} className="text-emerald-700" />
            <h3 className="text-base font-bold text-slate-900">
              {vi ? "Chỉ số sinh hiệu & Khám lâm sàng" : "Vitals & Clinical Examination"}
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <span className="text-[10px] uppercase font-bold text-slate-500">
                {vi ? "Mạch" : "Pulse"}
              </span>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {ketQua.sinhHieu.mach} <span className="text-[10px] text-slate-500">bpm</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <span className="text-[10px] uppercase font-bold text-slate-500">
                {vi ? "Huyết áp" : "Blood Pressure"}
              </span>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {ketQua.sinhHieu.huyetApTamThu}/{ketQua.sinhHieu.huyetApTamTruong}{" "}
                <span className="text-[10px] text-slate-500">mmHg</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <span className="text-[10px] uppercase font-bold text-slate-500">
                {vi ? "Nhiệt độ" : "Temperature"}
              </span>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {ketQua.sinhHieu.nhietDo} <span className="text-[10px] text-slate-500">°C</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <span className="text-[10px] uppercase font-bold text-slate-500">
                {vi ? "Nhịp thở" : "Respiration"}
              </span>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {ketQua.sinhHieu.nhipTho} <span className="text-[10px] text-slate-500">/phút</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <span className="text-[10px] uppercase font-bold text-slate-500">
                {vi ? "Cân nặng" : "Weight"}
              </span>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {ketQua.sinhHieu.canNang} <span className="text-[10px] text-slate-500">kg</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <span className="text-[10px] uppercase font-bold text-slate-500">
                {vi ? "Chiều cao" : "Height"}
              </span>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {ketQua.sinhHieu.chieuCao} <span className="text-[10px] text-slate-500">cm</span>
              </p>
            </div>
          </div>

          {ketQua.khamLamSang && (
            <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 leading-relaxed border border-slate-200">
              <strong>{vi ? "Khám lâm sàng: " : "Clinical findings: "}</strong>
              {ketQua.khamLamSang}
            </div>
          )}
        </div>
      )}

      {/* Diagnosis and Doctor Instructions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Stethoscope size={18} className="text-emerald-700" />
          <h3 className="text-base font-bold text-slate-900">
            {vi ? "Chẩn đoán y khoa" : "Medical Diagnosis"}
          </h3>
        </div>

        <div className="space-y-3">
          {ketQua.lyDoKham && (
            <div>
              <span className="text-xs text-slate-500">{vi ? "Lý do khám" : "Reason for visit"}</span>
              <p className="text-xs font-semibold text-slate-700 mt-0.5">{ketQua.lyDoKham}</p>
            </div>
          )}

          <div>
            <span className="text-xs text-slate-500">{vi ? "Chẩn đoán chính" : "Primary Diagnosis"}</span>
            <p className="text-base font-bold text-slate-900 mt-0.5">
              {ketQua.chanDoan}
              {ketQua.icdChinh?.ma && (
                <span className="ml-2 inline-flex items-center rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-mono font-bold text-emerald-800">
                  {ketQua.icdChinh.ma}
                </span>
              )}
            </p>
          </div>

          {ketQua.chanDoanKemTheo && (
            <div>
              <span className="text-xs text-slate-500">{vi ? "Chẩn đoán kèm theo" : "Secondary Diagnosis"}</span>
              <p className="text-xs font-semibold text-slate-700 mt-0.5">{ketQua.chanDoanKemTheo}</p>
            </div>
          )}

          {ketQua.ghiChu && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 leading-relaxed">
              <strong>{vi ? "Lời dặn của bác sĩ: " : "Doctor's Advice: "}</strong>
              {ketQua.ghiChu}
            </div>
          )}

          {ketQua.ngayTaiKhamDeXuat && (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
              <Clock size={15} />
              <span>
                {vi
                  ? `Ngày hẹn tái khám: ${formatFullDate(ketQua.ngayTaiKhamDeXuat, "vi")}`
                  : `Follow-up appointment date: ${formatFullDate(ketQua.ngayTaiKhamDeXuat, "en")}`}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Prescription Table */}
      {ketQua.donThuoc && ketQua.donThuoc.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Pill size={18} className="text-emerald-700" />
            <h3 className="text-base font-bold text-slate-900">
              {vi ? "Đơn thuốc điện tử" : "Electronic Prescription"}
            </h3>
          </div>

          {/* Điện thoại: mỗi thuốc là một thẻ; từ sm trở lên là bảng. */}
          <ul className="space-y-2 sm:hidden">
            {ketQua.donThuoc.map((thuoc, idx) => (
              <li
                key={thuoc.idThuoc || idx}
                className="rounded-xl border border-slate-200 p-3 text-xs space-y-2"
              >
                <div className="font-semibold">
                  <p className="text-slate-900">
                    <span className="font-mono font-normal text-slate-400">{idx + 1}</span>
                    <span className="text-slate-300"> · </span>
                    {thuoc.tenThuoc}
                  </p>
                  {renderMeta(thuoc) && (
                    <p className="text-[11px] font-normal text-slate-500 italic">{renderMeta(thuoc)}</p>
                  )}
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                  <dt className="text-slate-500">{rxLabels.quantity}</dt>
                  <dd className="font-bold text-slate-800">{renderQuantity(thuoc)}</dd>
                  <dt className="text-slate-500">{rxLabels.directions}</dt>
                  <dd className="text-slate-600">{thuoc.lieuDung || thuoc.cachDung}</dd>
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">{rxLabels.medication}</th>
                  <th className="py-2.5 px-3 text-center">{rxLabels.quantity}</th>
                  <th className="py-2.5 px-3">{rxLabels.directions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {ketQua.donThuoc.map((thuoc, idx) => (
                  <tr key={thuoc.idThuoc || idx} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-semibold">
                      <p className="text-slate-900">{thuoc.tenThuoc}</p>
                      {renderMeta(thuoc) && (
                        <p className="text-[11px] font-normal text-slate-500 italic">{renderMeta(thuoc)}</p>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold">{renderQuantity(thuoc)}</td>
                    <td className="py-2.5 px-3 text-slate-600">{thuoc.lieuDung || thuoc.cachDung}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default VisitResultDetail;
