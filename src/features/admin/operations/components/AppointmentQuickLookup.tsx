import { useState, type FormEvent } from "react";
import { adminBookingService as bookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { notifyAuth } from "@/utils/authNotification";
import { ReissueTicketModal } from "@/shared/components/booking/ReissueTicketModal";
import { formatFullDate } from "@/utils/dateFormatting";
import type { LichHenQuanTriResponse } from "@/types/booking.type";
import { timeOf } from "../appointmentLabels";
import { AppointmentStatusPill } from "./appointments/AppointmentStatusPill";
import styles from "../../AdminDashboardPage.module.css";

interface AppointmentQuickLookupProps {
  onMessage: (text: string) => void;
  onError: (text: string) => void;
}

export function AppointmentQuickLookup({
  onMessage,
  onError,
}: AppointmentQuickLookupProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";

  // Appointment lookup by code (maTraCuu / maPhieuKham)
  const [appointmentLookupCode, setAppointmentLookupCode] = useState("");
  const [lookupResult, setLookupResult] = useState<LichHenQuanTriResponse | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [reissueTarget, setReissueTarget] = useState<{
    id: number;
    code?: string;
    name?: string;
  } | null>(null);

  const handleLookupAppointment = async (e: FormEvent) => {
    e.preventDefault();
    if (!appointmentLookupCode.trim()) return;
    setIsLookingUp(true);
    setLookupError("");
    setLookupResult(null);
    try {
      const res = await bookingService.traCuuLichHenQuanTri(appointmentLookupCode.trim());
      if (res.thanhCong && res.duLieu) {
        setLookupResult(res.duLieu);
      } else {
        setLookupError(res.thongDiep || (vi ? "Không tìm thấy lịch hẹn" : "Appointment not found"));
      }
    } catch (err: any) {
      setLookupError(err?.response?.data?.thongDiep || (vi ? "Không tìm thấy lịch hẹn" : "Appointment not found"));
    } finally {
      setIsLookingUp(false);
    }
  };

  return (
    <>
      {/* Tra cứu nhanh lịch hẹn theo mã */}
      <div className="mb-6 rounded-2xl border border-teal-100 bg-teal-50/40 p-4">
        <h3 className="text-xs font-bold text-teal-900 mb-2">
          {vi
            ? "Tra cứu nhanh lịch hẹn (ECL-… / LK-… / BN… / token)"
            : "Quick Appointment Lookup (ECL-… / LK-… / BN… / token)"}
        </h3>
        <form onSubmit={handleLookupAppointment} className="flex gap-2">
          <input
            className={styles.searchInput}
            value={appointmentLookupCode}
            onChange={(e) => setAppointmentLookupCode(e.target.value)}
            placeholder="ECL-… / LK-… / BN… / token"
          />
          <button
            type="submit"
            disabled={isLookingUp}
            className={styles.actionBtn}
          >
            {isLookingUp ? (vi ? "Đang tìm..." : "Searching...") : (vi ? "Tra cứu" : "Lookup")}
          </button>
        </form>

        {lookupError && (
          <p className="mt-2 text-xs text-rose-600">{lookupError}</p>
        )}

        {lookupResult && (
          <div className="mt-3 rounded-xl bg-white p-3 border border-teal-200 shadow-sm text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <div>
                <span className="font-bold text-slate-800 text-sm">{lookupResult.benhNhan.hoTen}</span>
                <span className="ml-2 text-slate-500">({lookupResult.maTraCuu})</span>
                {lookupResult.maLuotKham && (
                  <span className="ml-2 font-mono text-slate-600">
                    {vi ? "Mã lượt khám: " : "Exam code: "}
                    {lookupResult.maLuotKham}
                  </span>
                )}
              </div>
              <AppointmentStatusPill status={lookupResult.trangThai} />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-slate-600">
              <p><strong>{vi ? "Bác sĩ:" : "Doctor:"}</strong> {lookupResult.bacSi?.hoTen}</p>
              <p><strong>{vi ? "Thời gian:" : "Time:"}</strong> {formatFullDate(lookupResult.gioKhamDuKien, lang)} · {timeOf(lookupResult.gioKhamDuKien)}</p>
              <p><strong>{vi ? "Phòng khám:" : "Room:"}</strong> {lookupResult.phongKham?.tenPhong}</p>
              <p><strong>{vi ? "Lý do khám:" : "Reason:"}</strong> {lookupResult.lyDoKham}</p>
            </div>
            {lookupResult.doiChieu?.canDoiChieu && (
              <div className="mt-2 flex items-center justify-between bg-amber-50 p-2 rounded text-amber-900 border border-amber-200">
                <span className="text-[11px] font-medium">
                  {vi ? "Thông tin đặt lịch khác hồ sơ bệnh nhân, cần đối chiếu giấy tờ!" : "Verification needed!"}
                </span>
                {lookupResult.id && (
                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={async () => {
                      if (!lookupResult.id) return;
                      try {
                        const res = await bookingService.danhDauDaDoiChieuQuanTri(lookupResult.id);
                        if (res.thanhCong) {
                          setLookupResult({
                            ...lookupResult,
                            doiChieu: { ...lookupResult.doiChieu, canDoiChieu: false }
                          });
                          const successMsg = res.thongDiep || (vi ? "Đã đối chiếu giấy tờ thành công" : "Verified successfully");
                          onMessage(successMsg);
                          notifyAuth("success", vi ? "Thành công" : "Success", successMsg);
                        }
                      } catch (err: any) {
                        onError(err?.message || "Error");
                      }
                    }}
                  >
                    {vi ? "Đã đối chiếu" : "Mark Verified"}
                  </button>
                )}
              </div>
            )}
            {lookupResult.id && (
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  className={styles.actionBtnTeal}
                  onClick={() =>
                    setReissueTarget({
                      id: Number(lookupResult.id),
                      code: lookupResult.maTraCuu,
                      name: lookupResult.benhNhan.hoTen,
                    })
                  }
                >
                  {vi ? "Cấp lại phiếu / sổ khám tại quầy" : "Reissue Ticket / EMR at Counter"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {reissueTarget && (
        <ReissueTicketModal
          isOpen={Boolean(reissueTarget)}
          appointmentId={reissueTarget.id}
          appointmentCode={reissueTarget.code}
          patientName={reissueTarget.name}
          onClose={() => setReissueTarget(null)}
          onReissue={async (id, payload) => {
            const res = await bookingService.capLaiLienKetPhieuKham(id, payload);
            if (res.thanhCong && res.duLieu) {
              return res.duLieu;
            }
            throw new Error(res.thongDiep || (vi ? "Không thể cấp lại liên kết" : "Failed to reissue link"));
          }}
        />
      )}
    </>
  );
}
