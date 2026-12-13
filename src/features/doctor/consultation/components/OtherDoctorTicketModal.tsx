import type { ReactNode } from "react";
import { Button, Modal } from "antd";
import { CalendarCheck, Info, UserRound } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatFullDate, formatFullDateWithWeekday } from "@/utils/dateFormatting";
import type { PhieuKhamResponse } from "@/types/booking.type";
import type { GioiTinh, TrangThaiLichHen } from "@/types/common.type";
import type { LichHenTrongNgayItem } from "@/types/consultation.type";
import { TRANG_THAI_LABELS } from "../appointmentStatus";

interface OtherDoctorTicketModalProps {
  open: boolean;
  ticket: PhieuKhamResponse;
  myAppointment: LichHenTrongNgayItem | null;
  onOpenMine: (id: number) => void;
  onClose: () => void;
}

/** "HH:mm" của chuỗi ngày giờ ISO từ backend (giờ địa phương, không đổi múi giờ). */
const hhmm = (value: string | null | undefined) => value?.slice(11, 16) || "—";

/** Buổi theo giờ bắt đầu khung, cùng mốc với BuoiKham của backend: trước 12h sáng, trước 17h chiều, còn lại tối. */
const buoiLabel = (gioBatDauKhung: string, vi: boolean) => {
  const hour = Number(gioBatDauKhung.slice(11, 13));
  if (hour < 12) return vi ? "Buổi sáng" : "Morning";
  if (hour < 17) return vi ? "Buổi chiều" : "Afternoon";
  return vi ? "Buổi tối" : "Evening";
};

const genderLabel = (gioiTinh: GioiTinh | undefined, vi: boolean) =>
  gioiTinh === "NAM"
    ? vi ? "Nam" : "Male"
    : gioiTinh === "NU"
      ? vi ? "Nữ" : "Female"
      : vi ? "Khác" : "Other";

const statusMeta = (trangThai: TrangThaiLichHen) =>
  TRANG_THAI_LABELS[trangThai] ?? {
    vi: trangThai,
    en: trangThai,
    color: "bg-slate-100 text-slate-600 border-slate-200",
  };

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-3 py-2">
      <dt className="text-xs font-semibold text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-800">{children}</dd>
    </div>
  );
}

/**
 * Phiếu khám quét / dán được nhưng thuộc bác sĩ khác: hiện thông tin phiếu (công khai) thay cho báo lỗi.
 * Hồ sơ bệnh án của lượt đó vẫn chỉ bác sĩ phụ trách mở được; nếu tôi cũng có lịch hẹn với bệnh nhân này
 * thì mời mở lượt khám của tôi.
 */
export function OtherDoctorTicketModal({
  open,
  ticket,
  myAppointment,
  onOpenMine,
  onClose,
}: OtherDoctorTicketModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { bacSi, benhNhan, phongKham } = ticket;
  const doctorName = [bacSi?.hocVi, bacSi?.hoTen].filter(Boolean).join(" ");
  const status = statusMeta(ticket.trangThai);
  const myStatus = myAppointment ? statusMeta(myAppointment.trangThai) : null;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      centered
      destroyOnHidden
      width={520}
      title={
        <span className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Info className="h-5 w-5 shrink-0 text-amber-600" aria-hidden />
          {vi ? "Phiếu khám thuộc bác sĩ khác" : "This visit belongs to another doctor"}
        </span>
      }
      footer={
        <div className="flex flex-col gap-3">
          {myAppointment ? (
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-left">
              <Button
                type="primary"
                block
                icon={<CalendarCheck className="h-4 w-4" aria-hidden />}
                onClick={() => onOpenMine(myAppointment.id)}
              >
                {vi ? "Mở lượt khám của tôi với bệnh nhân này" : "Open my visit with this patient"}
              </Button>
              <p className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-xs text-slate-600">
                <span>
                  {formatFullDate(myAppointment.gioKhamDuKien, lang)} · {hhmm(myAppointment.gioKhamDuKien)}
                </span>
                {myStatus && (
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${myStatus.color}`}
                  >
                    {vi ? myStatus.vi : myStatus.en}
                  </span>
                )}
              </p>
            </div>
          ) : (
            <p className="text-left text-xs text-slate-500">
              {vi
                ? "Bạn không có lịch hẹn nào với bệnh nhân này."
                : "You have no appointment with this patient."}
            </p>
          )}
          <div className="flex justify-end">
            <Button onClick={onClose}>{vi ? "Đóng" : "Close"}</Button>
          </div>
        </div>
      }
    >
      <p className="mb-3 text-sm text-slate-600">
        {vi
          ? `Lượt khám này nằm trong hàng đợi của ${doctorName || "bác sĩ khác"}. Chỉ bác sĩ phụ trách mới khám và mở được hồ sơ bệnh án của lượt này.`
          : `This visit is in ${doctorName || "another doctor"}'s queue. Only that doctor can examine the patient and open the medical record for this visit.`}
      </p>

      <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4">
        <Row label={vi ? "Bác sĩ phụ trách" : "Assigned doctor"}>
          <span className="font-semibold">{doctorName || "—"}</span>
          {ticket.tenChuyenKhoa && (
            <span className="block text-xs text-slate-500">{ticket.tenChuyenKhoa}</span>
          )}
        </Row>
        <Row label={vi ? "Ngày khám" : "Visit date"}>
          {formatFullDateWithWeekday(ticket.ngay, lang)}
        </Row>
        <Row label={vi ? "Buổi · khung giờ" : "Session · slot"}>
          {buoiLabel(ticket.gioBatDauKhung, vi)} · {hhmm(ticket.gioBatDauKhung)}–
          {hhmm(ticket.gioKetThucKhung)}
          <span className="block text-xs text-slate-500">
            {vi ? "Giờ khám dự kiến" : "Expected time"}: {hhmm(ticket.gioKhamDuKien)}
          </span>
        </Row>
        <Row label={vi ? "Phòng" : "Room"}>
          {phongKham
            ? `${phongKham.tenPhong}${phongKham.tang ? ` · ${vi ? "Tầng" : "Floor"} ${phongKham.tang}` : ""}`
            : "—"}
        </Row>
        <Row label={vi ? "Số thứ tự" : "Queue no."}>
          <span className="font-bold">#{ticket.soThuTu}</span>
        </Row>
        <Row label={vi ? "Bệnh nhân" : "Patient"}>
          <span className="flex items-center gap-1.5 font-semibold">
            <UserRound className="h-3.5 w-3.5 text-slate-400" aria-hidden />
            {benhNhan.hoTen}
          </span>
          <span className="block text-xs text-slate-500">
            {[benhNhan.namSinh, genderLabel(benhNhan.gioiTinh, vi)].filter(Boolean).join(" · ")}
          </span>
        </Row>
        <Row label={vi ? "Trạng thái" : "Status"}>
          <span
            className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold ${status.color}`}
          >
            {vi ? status.vi : status.en}
          </span>
        </Row>
      </dl>
    </Modal>
  );
}
