import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { adminBookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { Modal } from "@/shared/components/ui/Modal";
import { formatDateTime, formatFullDate } from "@/utils/dateFormatting";
import type { LichHenQuanTriResponse } from "@/types/booking.type";
import {
  ACTOR_LABELS,
  CHANNEL_LABELS,
  EVENT_LABELS,
  RELATION_LABELS,
  SEX_LABELS,
  timeOf,
} from "../../appointmentLabels";
import { AppointmentStatusPill } from "./AppointmentStatusPill";
import styles from "../../../AdminDashboardPage.module.css";

interface AppointmentDetailModalProps {
  appointmentId: number;
  onClose: () => void;
  onCancel: (row: LichHenQuanTriResponse) => void;
  onReschedule: (row: LichHenQuanTriResponse) => void;
  /** Opens the completed visit's full exam record. */
  onViewExamDetail?: (row: LichHenQuanTriResponse) => void;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-800">{children}</dd>
    </div>
  );
}

function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h5 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
      {children}
    </h5>
  );
}

export function AppointmentDetailModal({
  appointmentId,
  onClose,
  onCancel,
  onReschedule,
  onViewExamDetail,
}: AppointmentDetailModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const pick = (label: { vi: string; en: string }) => (vi ? label.vi : label.en);

  const detailQuery = useQuery({
    queryKey: ["booking", "admin-appointments", "detail", appointmentId],
    queryFn: () => adminBookingService.getChiTietLichHenQuanTri(appointmentId),
  });
  const data = detailQuery.data?.duLieu;

  const renderBody = () => {
    if (detailQuery.isLoading) {
      return (
        <div className="space-y-3" aria-busy="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-4 animate-pulse rounded bg-slate-200" />
          ))}
        </div>
      );
    }
    if (detailQuery.isError || !data) {
      return (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>
            {vi
              ? "Không tải được chi tiết lịch hẹn."
              : "Could not load the appointment."}
          </span>
          <button
            type="button"
            className={styles.actionBtnDanger}
            onClick={() => void detailQuery.refetch()}
          >
            <RotateCcw size={13} aria-hidden="true" />
            {vi ? "Thử lại" : "Retry"}
          </button>
        </div>
      );
    }

    const row = data.lichHen;
    const history = [...data.lichSu].sort((a, b) =>
      b.thoiDiem.localeCompare(a.thoiDiem),
    );

    return (
      <div className="space-y-6">
        <section>
          <SectionHeading>{vi ? "Lịch hẹn" : "Appointment"}</SectionHeading>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={vi ? "Mã lịch hẹn" : "Code"}>
              <span className="font-mono">{row.maTraCuu}</span>
            </Field>
            <Field label={vi ? "Trạng thái" : "Status"}>
              <AppointmentStatusPill status={row.trangThai} />
            </Field>
            <Field label={vi ? "Giờ khám" : "Time"}>
              {formatFullDate(row.gioKhamDuKien, lang)} ·{" "}
              {timeOf(row.gioBatDauKhung)}–{timeOf(row.gioKetThucKhung)} ·{" "}
              {vi ? "STT" : "No."} {row.soThuTu}
            </Field>
            <Field label={vi ? "Bác sĩ" : "Doctor"}>{row.bacSi?.hoTen ?? "—"}</Field>
            <Field label={vi ? "Chuyên khoa" : "Specialty"}>
              {row.chuyenKhoa?.ten ?? "—"}
            </Field>
            <Field label={vi ? "Phòng" : "Room"}>
              {row.phongKham.tenPhong}
              {row.phongKham.tang ? ` · ${row.phongKham.tang}` : ""}
            </Field>
            <Field label={vi ? "Kênh đặt" : "Booking channel"}>
              {CHANNEL_LABELS[row.kenhDat] ? pick(CHANNEL_LABELS[row.kenhDat]) : "—"}
            </Field>
            <Field label={vi ? "Đặt lúc" : "Booked at"}>
              {formatDateTime(row.ngayDat, lang)}
            </Field>
            <Field label={vi ? "Lý do khám" : "Reason for visit"}>
              {row.lyDoKham || "—"}
            </Field>
            {row.lyDoHuy && (
              <Field label={vi ? "Lý do hủy" : "Cancellation reason"}>
                {row.lyDoHuy}
              </Field>
            )}
            {row.maLuotKham && (
              <Field label={vi ? "Mã lượt khám" : "Visit code"}>
                <span className="font-mono">{row.maLuotKham}</span>
              </Field>
            )}
          </dl>
        </section>

        <section>
          <SectionHeading>{vi ? "Bệnh nhân" : "Patient"}</SectionHeading>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={vi ? "Họ tên" : "Name"}>{row.benhNhan.hoTen}</Field>
            <Field label={vi ? "Ngày sinh" : "Date of birth"}>
              {formatFullDate(row.benhNhan.ngaySinh, lang)}
            </Field>
            <Field label={vi ? "Giới tính" : "Sex"}>
              {SEX_LABELS[row.benhNhan.gioiTinh]
                ? pick(SEX_LABELS[row.benhNhan.gioiTinh])
                : "—"}
            </Field>
            <Field label={vi ? "Số điện thoại" : "Phone"}>
              {row.benhNhan.soDienThoai ?? "—"}
            </Field>
            {row.nguoiGiamHo && (
              <Field label={vi ? "Người giám hộ" : "Guardian"}>
                {row.nguoiGiamHo.hoTen} (
                {RELATION_LABELS[row.nguoiGiamHo.quanHe]
                  ? pick(RELATION_LABELS[row.nguoiGiamHo.quanHe])
                  : row.nguoiGiamHo.quanHe}
                ) · {row.nguoiGiamHo.soDienThoai}
              </Field>
            )}
            <Field label={vi ? "Email liên hệ" : "Contact email"}>
              {data.emailLienHe ?? "—"}
            </Field>
            <Field label={vi ? "Tài khoản đặt" : "Booking account"}>
              {data.taiKhoanDat
                ? `${data.taiKhoanDat.hoTen} · ${data.taiKhoanDat.email}`
                : vi
                  ? "Khách"
                  : "Guest"}
            </Field>
            <Field label={vi ? "Ngôn ngữ" : "Language"}>
              {data.ngonNgu === "EN" ? "English" : "Tiếng Việt"}
            </Field>
          </dl>
        </section>

        {data.chuoiDoiLich.length > 1 && (
          <section>
            <SectionHeading>{vi ? "Chuỗi đổi lịch" : "Reschedule chain"}</SectionHeading>
            <ol className="space-y-1.5 text-sm">
              {data.chuoiDoiLich.map((link) => (
                <li key={link.id} className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-slate-800">{link.maTraCuu}</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-700">
                    {formatDateTime(link.gioKhamDuKien, lang)}
                  </span>
                  <span className="text-slate-500">·</span>
                  <AppointmentStatusPill status={link.trangThai} />
                  {link.laLichNay && (
                    <span className="text-xs font-semibold text-teal-700">
                      {vi ? "(lịch này)" : "(this one)"}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}

        <section>
          <SectionHeading>{vi ? "Nhật ký" : "Event log"}</SectionHeading>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500">
              {vi ? "Chưa có thao tác nào." : "No events yet."}
            </p>
          ) : (
            <ol className="space-y-2 text-sm">
              {history.map((event, index) => (
                <li
                  key={`${event.thoiDiem}-${event.suKien}-${index}`}
                  className="border-b border-slate-100 pb-2 last:border-b-0"
                >
                  <span className="text-slate-500 tabular-nums">
                    {formatDateTime(event.thoiDiem, lang)}
                  </span>
                  {" · "}
                  <span className="font-semibold text-slate-800">
                    {EVENT_LABELS[event.suKien]
                      ? pick(EVENT_LABELS[event.suKien])
                      : event.suKien}
                  </span>
                  {" · "}
                  <span className="text-slate-700">
                    {ACTOR_LABELS[event.nguoiThucHien.loai]
                      ? pick(ACTOR_LABELS[event.nguoiThucHien.loai])
                      : event.nguoiThucHien.loai}
                    {event.nguoiThucHien.hoTen ? ` ${event.nguoiThucHien.hoTen}` : ""}
                  </span>
                  {event.lyDo && (
                    <span className="text-slate-600"> · {event.lyDo}</span>
                  )}
                  {event.maTraCuuLienQuan && (
                    <span className="font-mono text-slate-600">
                      {" "}
                      → {event.maTraCuuLienQuan}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    );
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      closeOnBackdropClick
      maxWidth="lg"
      title={
        data
          ? `${vi ? "Lịch hẹn" : "Appointment"} ${data.lichHen.maTraCuu}`
          : vi
            ? "Chi tiết lịch hẹn"
            : "Appointment details"
      }
      footer={
        <>
          <button type="button" className={styles.actionBtnOutline} onClick={onClose}>
            {vi ? "Đóng" : "Close"}
          </button>
          {data?.lichHen.trangThai === "DA_HOAN_THANH" && onViewExamDetail && (
            <button
              type="button"
              className={styles.actionBtnOutline}
              onClick={() => onViewExamDetail(data.lichHen)}
            >
              {vi ? "Xem chi tiết khám" : "View exam detail"}
            </button>
          )}
          {data?.quanTriHuyDoiDuoc && (
            <>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => onReschedule(data.lichHen)}
              >
                {vi ? "Đổi lịch" : "Reschedule"}
              </button>
              <button
                type="button"
                className={styles.actionBtnDanger}
                onClick={() => onCancel(data.lichHen)}
              >
                {vi ? "Hủy lịch hẹn" : "Cancel appointment"}
              </button>
            </>
          )}
        </>
      }
    >
      {renderBody()}
    </Modal>
  );
}
