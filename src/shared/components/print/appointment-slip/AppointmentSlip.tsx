import { forwardRef, type ReactNode } from "react";
import type { PhieuKhamResponse } from "@/types/booking.type";
import { formatFullDateWithWeekday } from "@/utils/dateFormatting";
import { PrintClinicHeader } from "../PrintClinicHeader";
import { SEX, printStamp } from "../visit/printVisitFormat";

export interface AppointmentSlipProps {
  ticket: PhieuKhamResponse;
  qr: { src: string; caption: string } | null;
  vi: boolean;
  printedAt: Date;
}

const hhmm = (value: string | null | undefined) => (value ? value.slice(0, 5) : "");

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{children}</td>
    </tr>
  );
}

/** A5 appointment slip (phiếu khám). Plain markup, styled only by print CSS. */
export const AppointmentSlip = forwardRef<HTMLDivElement, AppointmentSlipProps>(
  function AppointmentSlip({ ticket, qr, vi, printedAt }, ref) {
    const { benhNhan, nguoiGiamHo, bacSi, phongKham } = ticket;
    const phone = benhNhan.soDienThoai ?? nguoiGiamHo?.soDienThoai;
    const patientExtra = [
      benhNhan.namSinh ? `${vi ? "SN" : "b."} ${benhNhan.namSinh}` : "",
      SEX[benhNhan.gioiTinh]?.[vi ? "vi" : "en"] ?? "",
    ].filter(Boolean);
    const slot = [hhmm(ticket.gioBatDauKhung), hhmm(ticket.gioKetThucKhung)].filter(Boolean);

    return (
      <div ref={ref} className="pd-doc slip">
        <PrintClinicHeader vi={vi} />
        <h1 className="pd-title">{vi ? "Phiếu khám bệnh" : "Appointment slip"}</h1>

        <div className="slip-stt pd-keep">
          <div className="slip-stt-label">{vi ? "Số thứ tự" : "Queue no."}</div>
          <div className="slip-stt-value">{ticket.soThuTu}</div>
        </div>

        <table className="pd-kv">
          <tbody>
            <Row label={vi ? "Mã tra cứu" : "Ticket code"}>
              <strong className="pd-mono">{ticket.maTraCuu}</strong>
            </Row>
            <Row label={vi ? "Ngày khám" : "Date"}>
              {formatFullDateWithWeekday(ticket.ngay, vi ? "vi" : "en")}
            </Row>
            <Row label={vi ? "Giờ khám dự kiến" : "Expected time"}>
              <strong>{hhmm(ticket.gioKhamDuKien) || "—"}</strong>
              {slot.length === 2 && (
                <span className="pd-muted"> ({slot.join("–")})</span>
              )}
            </Row>
            <Row label={vi ? "Bác sĩ" : "Doctor"}>
              {[bacSi.hocVi, bacSi.hoTen].filter(Boolean).join(" ")}
            </Row>
            <Row label={vi ? "Chuyên khoa" : "Specialty"}>{ticket.tenChuyenKhoa}</Row>
            <Row label={vi ? "Phòng khám" : "Room"}>
              {phongKham.tenPhong}
              {phongKham.tang ? ` · ${phongKham.tang}` : ""}
            </Row>
            <Row label={vi ? "Bệnh nhân" : "Patient"}>
              <strong>{benhNhan.hoTen}</strong>
              {patientExtra.length > 0 && (
                <span className="pd-muted"> ({patientExtra.join(", ")})</span>
              )}
            </Row>
            {nguoiGiamHo && (
              <Row label={vi ? "Người giám hộ" : "Guardian"}>{nguoiGiamHo.hoTen}</Row>
            )}
            {phone && (
              <Row label={vi ? "SĐT" : "Phone"}>
                <span className="pd-mono">{phone}</span>
              </Row>
            )}
            {ticket.lyDoKham && <Row label={vi ? "Lý do khám" : "Reason"}>{ticket.lyDoKham}</Row>}
            {ticket.maLuotKham && (
              <Row label={vi ? "Mã lượt khám" : "Visit code"}>
                <span className="pd-mono">{ticket.maLuotKham}</span>
              </Row>
            )}
            {ticket.hoSoNguoiBenh && (
              <Row label={vi ? "Mã người bệnh" : "Patient code"}>
                <span className="pd-mono">{ticket.hoSoNguoiBenh.maNguoiBenh}</span>
              </Row>
            )}
            {ticket.trangThai === "DA_HOAN_THANH" && (
              <Row label={vi ? "Trạng thái" : "Status"}>
                <strong>{vi ? "Đã khám" : "Completed"}</strong>
              </Row>
            )}
          </tbody>
        </table>

        <div className="slip-qr pd-keep">
          {qr ? (
            <>
              <img src={qr.src} alt="" className="slip-qr-img" />
              <div className="pd-small">{qr.caption}</div>
            </>
          ) : (
            <div className="pd-small">
              {vi
                ? `Dùng mã tra cứu ${ticket.maTraCuu} tại quầy tiếp đón`
                : `Give code ${ticket.maTraCuu} at reception`}
            </div>
          )}
        </div>

        <hr className="pd-rule" />
        <p className="pd-small slip-note">
          {vi
            ? "Vui lòng đến trước giờ hẹn 15 phút và mang theo CCCD/thẻ BHYT (nếu có)."
            : "Please arrive 15 minutes early and bring your ID / health-insurance card (if any)."}
        </p>
        <p className="pd-small pd-muted slip-note">
          {vi ? "In lúc" : "Printed"} {printStamp(printedAt)}
        </p>
      </div>
    );
  },
);
