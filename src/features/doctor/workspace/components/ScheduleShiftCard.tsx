import { Clock3 } from "lucide-react";
import type { CaLamViecResponse } from "@/types/booking.type";
import styles from "../../DoctorWorkspace.module.css";

interface ScheduleShiftCardProps {
  shift: CaLamViecResponse;
  isMorning: boolean;
  vi: boolean;
  onOpen: (shift: CaLamViecResponse) => void;
}

/**
 * 1 ca trong lịch tuần / ngày của bác sĩ: giờ, phòng và số lượt đã đặt. Ca đã hủy hiện xám, giờ gạch ngang, chữ
 * "Đã hủy" thay cho thanh tiến độ (ca đã hủy không còn lượt nào nên 0/0 chỉ gây hiểu nhầm).
 */
export function ScheduleShiftCard({ shift, isMorning, vi, onOpen }: ScheduleShiftCardProps) {
  const cancelled = shift.trangThai === "DA_HUY";
  const periodClass = cancelled
    ? styles.calendarShiftCancelled
    : isMorning
      ? styles.calendarShiftMorning
      : styles.calendarShiftAfternoon;
  const booked = shift.soLuotDaDat;
  const total = shift.tongSoLuot;
  const percent = total > 0 ? Math.min(100, Math.round((booked / total) * 100)) : 0;

  return (
    <div
      className={`${styles.calendarShiftCard} ${periodClass}`}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(shift);
      }}
      title={vi ? "Nhấp để xem chi tiết ca trực" : "Click to view shift details"}
    >
      <span className={styles.calendarShiftTime}>
        <Clock3 size={11} aria-hidden="true" />
        {shift.gioBatDau.slice(0, 5)} - {shift.gioKetThuc.slice(0, 5)}
      </span>
      <span className={styles.calendarShiftRoom}>{shift.phongKham.tenPhong}</span>
      {cancelled ? (
        <small style={{ fontSize: "9px", marginTop: "1px", fontWeight: 700 }}>
          {vi ? "Đã hủy" : "Cancelled"}
        </small>
      ) : (
        <>
          <div className={styles.shiftProgressBar}>
            <div className={styles.shiftProgressFill} style={{ width: `${percent}%` }} />
          </div>
          <small style={{ fontSize: "9px", marginTop: "1px", opacity: 0.85 }}>
            {booked}/{total} {vi ? "ca" : "slots"}
          </small>
        </>
      )}
    </div>
  );
}
