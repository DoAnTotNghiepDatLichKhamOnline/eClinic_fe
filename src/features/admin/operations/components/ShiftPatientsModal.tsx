import { useQuery } from "@tanstack/react-query";
import { adminBookingService as bookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { CaLamViecResponse } from "@/types/booking.type";

interface ShiftPatientsModalProps {
  shift: CaLamViecResponse;
  onClose: () => void;
}

/** Danh sách bệnh nhân đã đặt lịch trong 1 ca làm việc (chỉ xem). */
export function ShiftPatientsModal({ shift, onClose }: ShiftPatientsModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";

  const shiftPatientsQuery = useQuery({
    queryKey: ["booking", "admin-shift-patients", shift.idLichLamViec],
    queryFn: () => bookingService.getLichHenTheoCa(shift.idLichLamViec),
  });

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[100dvh] sm:max-h-[85vh] w-full max-w-2xl flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-4 bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {vi ? "Bệnh nhân trong ca khám" : "Patients in Shift"}
            </h3>
            <p className="text-xs text-slate-500">
              {shift.bacSi.hoTen}{" "}
              · {shift.ngay} (
              {shift.gioBatDau?.slice(0, 5)} -{" "}
              {shift.gioKetThuc?.slice(0, 5)}) ·{" "}
              {shift.phongKham.tenPhong}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {shiftPatientsQuery.isLoading ? (
            <p className="text-center text-xs text-slate-400 py-8">
              {vi ? "Đang tải danh sách..." : "Loading..."}
            </p>
          ) : (shiftPatientsQuery.data?.duLieu ?? []).length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-8">
              {vi
                ? "Chưa có bệnh nhân nào đặt lịch trong ca này."
                : "No patients booked for this shift."}
            </p>
          ) : (
            <div className="space-y-3">
              {(shiftPatientsQuery.data?.duLieu ?? []).map((appt: any) => {
                const patientName =
                  appt.benhNhan?.hoTen ||
                  appt.hoTenBenhNhan ||
                  (vi ? "Bệnh nhân" : "Patient");
                const lookupCode = appt.maTraCuu || appt.maPhieuKham || "—";
                const birthYear = appt.benhNhan?.tuoi
                  ? `${appt.benhNhan.tuoi} ${vi ? "tuổi" : "yo"}`
                  : appt.namSinhBenhNhan || appt.benhNhan?.ngaySinh || "";
                const gender =
                  appt.benhNhan?.gioiTinh === "NAM" ||
                  appt.gioiTinhBenhNhan === "NAM"
                    ? vi
                      ? "Nam"
                      : "Male"
                    : appt.benhNhan?.gioiTinh === "NU" ||
                        appt.gioiTinhBenhNhan === "NU"
                      ? vi
                        ? "Nữ"
                        : "Female"
                      : "";
                const phone =
                  appt.benhNhan?.soDienThoai ||
                  appt.soDienThoaiBenhNhan ||
                  appt.nguoiGiamHo?.soDienThoai ||
                  "";
                const timeStr = appt.gioKhamDuKien
                  ? typeof appt.gioKhamDuKien === "string" &&
                    appt.gioKhamDuKien.includes("T")
                    ? appt.gioKhamDuKien.split("T")[1].slice(0, 5)
                    : appt.gioKhamDuKien
                  : appt.gioBatDauKhung
                    ? `${typeof appt.gioBatDauKhung === "string" && appt.gioBatDauKhung.includes("T") ? appt.gioBatDauKhung.split("T")[1].slice(0, 5) : appt.gioBatDauKhung} - ${typeof appt.gioKetThucKhung === "string" && appt.gioKetThucKhung.includes("T") ? appt.gioKetThucKhung.split("T")[1].slice(0, 5) : appt.gioKetThucKhung}`
                    : "";

                return (
                  <div
                    key={appt.id ?? lookupCode}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-xs hover:border-slate-300 transition-colors bg-white shadow-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-teal-800 bg-teal-50 border border-teal-100 px-2 py-0.5 rounded-md">
                          STT #{appt.soThuTu}
                        </span>
                        <span className="font-semibold text-slate-800 text-sm">
                          {patientName}
                        </span>
                        {(birthYear || gender) && (
                          <span className="text-[11px] text-slate-500">
                            (
                            {[gender, birthYear]
                              .filter(Boolean)
                              .join(" · ")}
                            )
                          </span>
                        )}
                      </div>
                      <div className="text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                        {timeStr && (
                          <span className="font-medium text-slate-700">
                            {timeStr}
                          </span>
                        )}
                        <span>·</span>
                        <span>
                          {vi ? "Mã" : "Code"}:{" "}
                          <strong className="font-mono text-slate-700">
                            {lookupCode}
                          </strong>
                        </span>
                        {phone && (
                          <>
                            <span>·</span>
                            <span>
                              {vi ? "SĐT" : "Phone"}: {phone}
                            </span>
                          </>
                        )}
                      </div>
                      {appt.lyDoKham && (
                        <p className="text-slate-600 italic mt-1 bg-slate-50 rounded px-2 py-1">
                          {vi ? "Lý do khám" : "Reason"}: {appt.lyDoKham}
                        </p>
                      )}
                      {appt.doiChieu?.canDoiChieu && (
                        <span className="inline-block mt-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                          ⚠️{" "}
                          {vi
                            ? "Thông tin khác hồ sơ, cần đối chiếu"
                            : "Verification needed"}
                        </span>
                      )}
                    </div>
                    <div className="text-right flex flex-col items-end gap-1">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                        {appt.trangThai}
                      </span>
                      {appt.canDoiLich && (
                        <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded">
                          {vi ? "Chờ đổi lịch" : "Reschedule needed"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="border-t border-slate-100 px-4 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-slate-50 flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700"
          >
            {vi ? "Đóng" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
