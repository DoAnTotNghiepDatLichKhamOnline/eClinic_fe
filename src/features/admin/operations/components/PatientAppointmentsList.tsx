import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import { adminBookingService as bookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatFullDate } from "@/utils/dateFormatting";
import { getApiErrorMessage } from "@/utils/apiError";
import { timeOf } from "../appointmentLabels";
import { visitDetailPath, type VisitNavState } from "../visitRoutes";
import { AppointmentStatusPill } from "./appointments/AppointmentStatusPill";
import styles from "../../AdminDashboardPage.module.css";

interface PatientAppointmentsListProps {
  patientId: number;
  onMessage: (message: string) => void;
  onError: (message: string) => void;
}

/** A profile's appointments (every status, latest first), with the visit link for completed ones. */
export function PatientAppointmentsList({
  patientId,
  onMessage,
  onError,
}: PatientAppointmentsListProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const client = useQueryClient();
  const location = useLocation();
  const navState: VisitNavState = { from: location.pathname + location.search };

  const appointmentsQuery = useQuery({
    queryKey: ["booking", "admin-patient-appointments", patientId],
    queryFn: () =>
      bookingService.getLichHenTrongHoSoQuanTri(patientId, {
        trang: 0,
        kichThuoc: 50,
      }),
  });

  const markVerified = async (appointmentId: number) => {
    try {
      const res = await bookingService.danhDauDaDoiChieuQuanTri(appointmentId);
      if (!res.thanhCong) throw new Error(res.thongDiep);
      onMessage(
        res.thongDiep ||
          (vi ? "Đã xác nhận đối chiếu giấy tờ thành công" : "Document verified"),
      );
      await client.invalidateQueries({
        queryKey: ["booking", "admin-patient-appointments", patientId],
      });
    } catch (err) {
      onError(getApiErrorMessage(err, "Error"));
    }
  };

  const appointments = appointmentsQuery.data?.duLieu?.noiDung;
  if (!appointments) return null;

  return (
    <div className="mt-6">
      <h3 className="mb-2 font-semibold">{vi ? "Lịch sử lịch hẹn" : "Appointment history"}</h3>
      <div className="grid gap-2">
        {appointments.map((appointment) => (
          <div
            className="border-b border-slate-100 py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
            key={appointment.id}
          >
            <div className="min-w-0">
              <strong>
                {formatFullDate(appointment.gioKhamDuKien, lang)} ·{" "}
                <span className="tabular-nums">{timeOf(appointment.gioBatDauKhung)}</span>
              </strong>
              <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                <span>{appointment.bacSi?.hoTen ?? "—"}</span>
                <span>·</span>
                <span className="font-mono">{appointment.maTraCuu}</span>
                <AppointmentStatusPill status={appointment.trangThai} />
              </p>
              {appointment.doiChieu?.canDoiChieu && (
                <span className="inline-block mt-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                  {vi
                    ? "Cần đối chiếu giấy tờ (Họ tên / Ngày sinh)"
                    : "Document verification needed"}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {appointment.trangThai === "DA_HOAN_THANH" && (
                <Link
                  to={visitDetailPath(patientId, appointment.id)}
                  state={navState}
                  className={`${styles.actionBtn} text-teal-700 bg-teal-50 hover:bg-teal-100 border-teal-200`}
                >
                  {vi ? "Xem chi tiết khám" : "View exam detail"}
                </Link>
              )}
              {appointment.doiChieu?.canDoiChieu && (
                <button
                  type="button"
                  className={styles.actionBtn}
                  onClick={() => void markVerified(appointment.id)}
                >
                  {vi ? "Đã đối chiếu" : "Mark Verified"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
