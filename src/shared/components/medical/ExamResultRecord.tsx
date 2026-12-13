import { Activity, CalendarClock, FileText, Pill } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatFullDate } from "@/utils/dateFormatting";
import type { ExamResultRecordData } from "@/types/consultation.type";

type Medicine = NonNullable<ExamResultRecordData["donThuoc"]>[number];

interface ExamResultRecordProps {
  ketQua: ExamResultRecordData;
  maLuotKham?: string | null;
}

/**
 * Hồ sơ kết quả khám & bệnh án, chỉ đọc: lý do và khám lâm sàng, chẩn đoán + ICD,
 * sinh hiệu, đơn thuốc, lời dặn và ngày tái khám. Dùng chung cho bệnh nhân và bác sĩ.
 */
export function ExamResultRecord({ ketQua, maLuotKham }: ExamResultRecordProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  // Backend gửi null cho chỉ số không đo: ẩn ô trống, và ẩn cả mục khi không đo chỉ số nào.
  const hasVitals = Object.values(ketQua.sinhHieu ?? {}).some((value) => value != null);

  // Nhãn cột đơn thuốc, dùng chung cho tiêu đề bảng (desktop) và thẻ thuốc (điện thoại).
  const rxLabels = {
    medication: vi ? "Tên thuốc / Hoạt chất" : "Medication",
    dosage: vi ? "Liều dùng & Cách dùng" : "Dosage & Usage",
    days: vi ? "Số ngày" : "Days",
    quantity: vi ? "Số lượng" : "Qty",
  };
  const renderDosage = (medicine: Medicine) => (
    <>
      <span className="font-medium text-slate-700">{medicine.lieuDung}</span>
      {medicine.soLanMoiNgay && (
        <span className="text-[11px] text-slate-500 block">
          {medicine.soLanMoiNgay} {vi ? "lần/ngày" : "times/day"}
        </span>
      )}
      {medicine.ghiChuSuDung && (
        <span className="text-[11px] text-blue-600 block mt-0.5">
          {medicine.ghiChuSuDung}
        </span>
      )}
    </>
  );
  const renderDays = (medicine: Medicine) =>
    medicine.soNgayDung ? `${medicine.soNgayDung} ${vi ? "ngày" : "days"}` : "—";
  const renderQuantity = (medicine: Medicine) => `${medicine.soLuong ?? "—"} ${medicine.donVi || ""}`;

  return (
    <section className="border-t border-slate-200 pt-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-slate-800 flex items-center gap-2">
          <FileText size={18} className="text-emerald-700" />
          {vi ? "Hồ sơ kết quả khám & Bệnh án" : "Medical Examination Record"}
        </h3>
        {maLuotKham && (
          <span className="text-xs text-slate-600">
            {vi ? "Mã lượt khám: " : "Examination code: "}
            <span className="font-mono font-bold text-slate-900">{maLuotKham}</span>
          </span>
        )}
        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
          {vi ? "Đã có kết luận" : "Completed Record"}
        </span>
      </div>

      {/* Lý do & Khám lâm sàng */}
      {(ketQua.lyDoKham || ketQua.khamLamSang) && (
        <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1.5 border border-slate-200/70">
          {ketQua.lyDoKham && (
            <p>
              <b className="text-slate-900">{vi ? "Lý do khám:" : "Chief complaint:"} </b>
              {ketQua.lyDoKham}
            </p>
          )}
          {ketQua.khamLamSang && (
            <p>
              <b className="text-slate-900">{vi ? "Khám lâm sàng:" : "Clinical notes:"} </b>
              {ketQua.khamLamSang}
            </p>
          )}
        </div>
      )}

      {/* Chẩn đoán & ICD-10 */}
      <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 space-y-2">
        <div className="flex flex-wrap items-start gap-2 text-xs">
          <span className="font-bold text-emerald-900 shrink-0 mt-0.5">
            {vi ? "Chẩn đoán xác định:" : "Primary diagnosis:"}
          </span>
          <span className="font-semibold text-slate-900 text-sm">
            {ketQua.chanDoan}
          </span>
        </div>
        {(ketQua.icdChinh || ketQua.maIcdChinh) && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-emerald-900 shrink-0">
              {vi ? "Mã bệnh (ICD-10):" : "ICD-10 Code:"}
            </span>
            <span className="inline-block px-2 py-0.5 rounded bg-emerald-200/70 text-emerald-900 font-mono font-bold text-xs">
              {ketQua.icdChinh ? `${ketQua.icdChinh.ma} - ${ketQua.icdChinh.ten}` : ketQua.maIcdChinh}
            </span>
          </div>
        )}
        {ketQua.chanDoanKemTheo && (
          <div className="flex items-start gap-2 text-xs text-slate-600">
            <span className="font-medium shrink-0">{vi ? "Chẩn đoán kèm theo:" : "Secondary diagnosis:"}</span>
            <span>{ketQua.chanDoanKemTheo}</span>
          </div>
        )}
      </div>

      {/* Chỉ số sinh hiệu */}
      {hasVitals && ketQua.sinhHieu && (
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
            <Activity size={14} className="text-rose-500" />
            {vi ? "Chỉ số sinh hiệu đo được" : "Vital Signs"}
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {(ketQua.sinhHieu.huyetApTamThu || ketQua.sinhHieu.huyetApTamTruong) && (
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-400 block text-[11px]">{vi ? "Huyết áp" : "Blood pressure"}</span>
                <strong className="text-slate-800 text-sm">
                  {ketQua.sinhHieu.huyetApTamThu ?? "—"} / {ketQua.sinhHieu.huyetApTamTruong ?? "—"}{" "}
                  <span className="text-[11px] font-normal text-slate-500">mmHg</span>
                </strong>
              </div>
            )}
            {ketQua.sinhHieu.mach != null && (
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-400 block text-[11px]">{vi ? "Mạch" : "Pulse"}</span>
                <strong className="text-slate-800 text-sm">
                  {ketQua.sinhHieu.mach}{" "}
                  <span className="text-[11px] font-normal text-slate-500">{vi ? "nhịp/phút" : "bpm"}</span>
                </strong>
              </div>
            )}
            {ketQua.sinhHieu.nhietDo != null && (
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-400 block text-[11px]">{vi ? "Thân nhiệt" : "Temp"}</span>
                <strong className="text-slate-800 text-sm">
                  {ketQua.sinhHieu.nhietDo}{" "}
                  <span className="text-[11px] font-normal text-slate-500">°C</span>
                </strong>
              </div>
            )}
            {ketQua.sinhHieu.nhipTho != null && (
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-400 block text-[11px]">{vi ? "Nhịp thở" : "Respiration"}</span>
                <strong className="text-slate-800 text-sm">
                  {ketQua.sinhHieu.nhipTho}{" "}
                  <span className="text-[11px] font-normal text-slate-500">{vi ? "lần/phút" : "bpm"}</span>
                </strong>
              </div>
            )}
            {ketQua.sinhHieu.canNang != null && (
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-400 block text-[11px]">{vi ? "Cân nặng" : "Weight"}</span>
                <strong className="text-slate-800 text-sm">
                  {ketQua.sinhHieu.canNang}{" "}
                  <span className="text-[11px] font-normal text-slate-500">kg</span>
                </strong>
              </div>
            )}
            {ketQua.sinhHieu.chieuCao != null && (
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-400 block text-[11px]">{vi ? "Chiều cao" : "Height"}</span>
                <strong className="text-slate-800 text-sm">
                  {ketQua.sinhHieu.chieuCao}{" "}
                  <span className="text-[11px] font-normal text-slate-500">cm</span>
                </strong>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Đơn thuốc */}
      {ketQua.donThuoc && ketQua.donThuoc.length > 0 && (
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
            <Pill size={14} className="text-blue-500" />
            {vi ? "Đơn thuốc được kê" : "Prescription"}
          </h4>
          {/* Điện thoại: mỗi thuốc là một thẻ; từ sm trở lên là bảng. */}
          <ul className="space-y-2 sm:hidden">
            {ketQua.donThuoc.map((medicine, index) => (
              <li
                key={`${medicine.tenThuoc}-${index}`}
                className="rounded-xl border border-slate-200 p-3 text-xs space-y-2"
              >
                <div>
                  <span className="font-medium text-slate-400">{index + 1}</span>
                  <span className="text-slate-300"> · </span>
                  <strong className="text-slate-800">{medicine.tenThuoc}</strong>
                  {medicine.hamLuong && (
                    <span className="text-[11px] text-slate-500"> {medicine.hamLuong}</span>
                  )}
                  {medicine.hoatChat && (
                    <span className="text-[11px] text-slate-400 block italic">({medicine.hoatChat})</span>
                  )}
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                  <dt className="text-slate-500">{rxLabels.dosage}</dt>
                  <dd>{renderDosage(medicine)}</dd>
                  <dt className="text-slate-500">{rxLabels.days}</dt>
                  <dd className="font-medium text-slate-700">{renderDays(medicine)}</dd>
                  <dt className="text-slate-500">{rxLabels.quantity}</dt>
                  <dd className="font-bold text-slate-800">{renderQuantity(medicine)}</dd>
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 sm:block">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="p-2.5">#</th>
                  <th className="p-2.5">{rxLabels.medication}</th>
                  <th className="p-2.5">{rxLabels.dosage}</th>
                  <th className="p-2.5">{rxLabels.days}</th>
                  <th className="p-2.5">{rxLabels.quantity}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ketQua.donThuoc.map((medicine, index) => (
                  <tr key={`${medicine.tenThuoc}-${index}`} className="hover:bg-slate-50/50">
                    <td className="p-2.5 font-medium text-slate-400">{index + 1}</td>
                    <td className="p-2.5">
                      <strong className="text-slate-800 block">{medicine.tenThuoc}</strong>
                      {medicine.hamLuong && (
                        <span className="text-[11px] text-slate-500">{medicine.hamLuong}</span>
                      )}
                      {medicine.hoatChat && (
                        <span className="text-[11px] text-slate-400 block italic">({medicine.hoatChat})</span>
                      )}
                    </td>
                    <td className="p-2.5">{renderDosage(medicine)}</td>
                    <td className="p-2.5 font-medium text-slate-700">{renderDays(medicine)}</td>
                    <td className="p-2.5 font-bold text-slate-800">{renderQuantity(medicine)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Lời dặn & Tái khám */}
      {(ketQua.ghiChu || ketQua.ngayTaiKhamDeXuat) && (
        <div className="rounded-xl bg-amber-50/60 border border-amber-200/80 p-3.5 text-xs text-amber-900 space-y-1.5">
          {ketQua.ghiChu && (
            <p>
              <b className="text-amber-950">{vi ? "Lời dặn của bác sĩ:" : "Doctor's instructions:"} </b>
              {ketQua.ghiChu}
            </p>
          )}
          {ketQua.ngayTaiKhamDeXuat && (
            <p className="flex items-center gap-1.5 font-semibold text-amber-950">
              <CalendarClock size={14} className="text-amber-700" />
              {vi ? "Hẹn tái khám đề xuất:" : "Suggested follow-up:"}{" "}
              {formatFullDate(ketQua.ngayTaiKhamDeXuat, lang)}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
