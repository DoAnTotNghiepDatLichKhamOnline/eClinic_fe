import { Link } from "react-router-dom";
import { buildVisitBookingPath } from "@/features/patient/appointment/appointment.utils";
import { useLanguage } from "@/shared/context/LanguageContext";
import type {
  ChatSuggestion,
  LanKham,
  LichHenCuaToi,
} from "@/types/chatbot.type";
import { formatFullDateWithWeekday } from "@/utils/dateFormatting";
import styles from "./SymptomChatWidget.module.css";

interface ChatSuggestionsProps {
  goiY: ChatSuggestion;
  onNavigate: () => void;
}

/** "2026-10-14T08:00:00" -> "08:00". */
const toHourMinute = (iso?: string | null) => (iso ? iso.slice(11, 16) : "");

/**
 * Cards under a chatbot reply: the appointment it booked, a proposed rebook slot, the "pick another date" link,
 * specialty/doctor/slot links, own appointments and visits.
 */
export function ChatSuggestions({ goiY, onNavigate }: ChatSuggestionsProps) {
  const { t, lang } = useLanguage();
  const booked = goiY.lichHenDaDat;
  const proposal = goiY.deXuatDatLai;
  const pick = goiY.chonNgayKhac;

  return (
    <div className={styles.suggestions}>
      {booked && (
        <a
          href={booked.linkPhieuKham || `/phieu-kham/${booked.maPhieuKham}`}
          className={`${styles.suggestionCard} ${styles.suggestionCardBooked}`}
          onClick={onNavigate}
        >
          <div className={styles.suggestionCardHeader}>
            <span className={styles.suggestionCardTitle}>
              ✓ {t({ en: "Appointment booked", vi: "Đã đặt lịch" })}
            </span>
            {booked.maTraCuu && (
              <span className={styles.suggestionBadge}>{booked.maTraCuu}</span>
            )}
          </div>
          <div className={styles.suggestionCardMeta}>
            <span>{formatFullDateWithWeekday(booked.ngay, lang)}</span>
            {booked.gioBatDauKhung && (
              <span>
                · {toHourMinute(booked.gioBatDauKhung)}
                {booked.gioKetThucKhung
                  ? `–${toHourMinute(booked.gioKetThucKhung)}`
                  : ""}
              </span>
            )}
          </div>
          <div className={styles.suggestionCardMeta}>
            {booked.hoTenBacSi && <span>BS {booked.hoTenBacSi}</span>}
            {booked.tenChuyenKhoa && <span>· {booked.tenChuyenKhoa}</span>}
            {booked.tenPhong && (
              <span>
                · {booked.tenPhong}
                {booked.tang ? ` · ${booked.tang}` : ""}
              </span>
            )}
          </div>
          {!booked.laBanThan && booked.hoTenBenhNhan && (
            <div className={styles.suggestionCardMeta}>
              <span>
                {t({ en: "Patient", vi: "Người khám" })}: {booked.hoTenBenhNhan}
              </span>
            </div>
          )}
          <span className={styles.suggestionCardLink}>
            {t({ en: "View ticket", vi: "Xem phiếu khám" })} →
          </span>
        </a>
      )}
      {proposal && (
        <div className={`${styles.suggestionCard} ${styles.suggestionCardStatic}`}>
          <div className={styles.suggestionCardHeader}>
            <span className={styles.suggestionCardTitle}>
              🕒 {t({ en: "Proposed new time", vi: "Đề xuất đặt lại lịch" })}
            </span>
            {proposal.maTraCuu && (
              <span className={styles.suggestionBadge}>{proposal.maTraCuu}</span>
            )}
          </div>
          <div className={styles.suggestionCardMeta}>
            <span>{formatFullDateWithWeekday(proposal.ngay, lang)}</span>
            <span>
              · {toHourMinute(proposal.gioBatDauKhung)}
              {proposal.gioKetThucKhung
                ? `–${toHourMinute(proposal.gioKetThucKhung)}`
                : ""}
            </span>
          </div>
          <div className={styles.suggestionCardMeta}>
            {proposal.hoTenBacSi && <span>BS {proposal.hoTenBacSi}</span>}
            {proposal.tenChuyenKhoa && <span>· {proposal.tenChuyenKhoa}</span>}
            {proposal.tenPhong && (
              <span>
                · {proposal.tenPhong}
                {proposal.tang ? ` · ${proposal.tang}` : ""}
              </span>
            )}
          </div>
          <span className={styles.suggestionCardHint}>
            {t({
              en: "Reply “Yes” to book, or name another date.",
              vi: "Trả lời “Đồng ý” để đặt, hoặc nêu ngày khác.",
            })}
          </span>
        </div>
      )}
      {pick && (
        <Link
          to={buildVisitBookingPath({
            kind: pick.loai,
            maPhieuKham: pick.maPhieuKham,
            idBacSi: pick.idBacSi ?? undefined,
            nearestDay: pick.somNhat,
          })}
          className={styles.suggestionCard}
          onClick={onNavigate}
        >
          <div className={styles.suggestionCardHeader}>
            <span className={styles.suggestionCardTitle}>
              📅{" "}
              {t({
                en: "Pick another date on the booking page",
                vi: "Chọn ngày khác trên trang đặt lịch",
              })}
            </span>
            {pick.maTraCuu && (
              <span className={styles.suggestionBadge}>{pick.maTraCuu}</span>
            )}
          </div>
        </Link>
      )}
      {goiY.chuyenKhoa && (
        <Link
          to={`/appointment?idChuyenKhoa=${goiY.chuyenKhoa.id}`}
          onClick={onNavigate}
        >
          {goiY.chuyenKhoa.ten} ·{" "}
          {t({ en: "Book this specialty", vi: "Đặt lịch chuyên khoa này" })}
        </Link>
      )}
      {goiY.bacSi?.map((doctor) => (
        <Link
          key={doctor.id}
          to={`/appointment?${goiY.chuyenKhoa?.id ? `idChuyenKhoa=${goiY.chuyenKhoa.id}&` : ""}idBacSi=${doctor.id}`}
          onClick={onNavigate}
        >
          {doctor.hocVi ? `${doctor.hocVi} ` : ""}
          {doctor.hoTen} ·{" "}
          {t({ en: "Book with this doctor", vi: "Đặt lịch với bác sĩ này" })}
        </Link>
      ))}
      {goiY.lichKham?.flatMap((schedule) =>
        schedule.khungGio.map((slot) => (
          <Link
            key={`${schedule.idLichLamViec}-${slot.gioBatDau}`}
            to={`/appointment?${goiY.chuyenKhoa?.id ? `idChuyenKhoa=${goiY.chuyenKhoa.id}&` : ""}idBacSi=${schedule.idBacSi}&ngay=${schedule.ngay}&idLichLamViec=${schedule.idLichLamViec}&gioBatDauKhung=${encodeURIComponent(slot.gioBatDau)}&gioKetThucKhung=${encodeURIComponent(slot.gioKetThuc)}`}
            onClick={onNavigate}
          >
            {schedule.hoTenBacSi} · {schedule.ngay} {slot.gioBatDau}
          </Link>
        )),
      )}
      {goiY.lichHenCuaToi?.map((item: LichHenCuaToi, index: number) => {
        const ticket = item.maPhieuKham || item.maTraCuu;
        return (
          <Link
            key={`lich-hen-${ticket || index}`}
            to={`/phieu-kham/${ticket}`}
            className={styles.suggestionCard}
            onClick={onNavigate}
          >
            <div className={styles.suggestionCardHeader}>
              <span className={styles.suggestionCardTitle}>
                📅 {t({ en: "Appointment", vi: "Lịch hẹn" })}:{" "}
                {item.hoTenBacSi ? `BS ${item.hoTenBacSi}` : item.tenChuyenKhoa}
              </span>
              {item.trangThai && (
                <span className={styles.suggestionBadge}>{item.trangThai}</span>
              )}
            </div>
            <div className={styles.suggestionCardMeta}>
              <span>{item.ngay}</span>
              {item.gioBatDauKhung && (
                <span>
                  · {item.gioBatDauKhung}
                  {item.gioKetThucKhung ? ` - ${item.gioKetThucKhung}` : ""}
                </span>
              )}
              {item.tenPhong && <span>· {item.tenPhong}</span>}
            </div>
          </Link>
        );
      })}
      {goiY.lanKham?.map((item: LanKham, index: number) => (
        <Link
          key={`lan-kham-${item.maPhieuKham || item.maTraCuu || index}`}
          to={`/patient/my-appointments`}
          className={styles.suggestionCard}
          onClick={onNavigate}
        >
          <div className={styles.suggestionCardHeader}>
            <span className={styles.suggestionCardTitle}>
              📋 {t({ en: "Visit Record", vi: "Lịch sử khám" })}:{" "}
              {item.tenChuyenKhoa ||
                (item.hoTenBacSi ? `BS ${item.hoTenBacSi}` : "")}
            </span>
            <span className={styles.suggestionBadge}>
              {t({ en: "Completed", vi: "Đã khám" })}
            </span>
          </div>
          <div className={styles.suggestionCardMeta}>
            <span>
              {t({ en: "Date", vi: "Ngày" })}: {item.ngay}
            </span>
            {item.ngayTaiKhamDeXuat && (
              <span>
                · {t({ en: "Follow-up", vi: "Tái khám" })}:{" "}
                {item.ngayTaiKhamDeXuat}
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
