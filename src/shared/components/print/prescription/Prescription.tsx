import { forwardRef, type ReactNode } from "react";
import { CLINIC_PRINT_INFO, clinicInfoValue } from "../clinicPrintInfo";
import type { PrintVisitData } from "../visit/printVisitData";
import {
  ageLabel,
  dateWords,
  dmy,
  drugTitle,
  isUnder72Months,
  padQty,
  printStamp,
  routeLabel,
  sexLabel,
  type PrintDrugLine,
} from "../visit/printVisitFormat";

export interface PrescriptionProps {
  data: PrintVisitData;
  printedAt: Date;
}

const Dots = () => <span className="rx-dots" />;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{children}</td>
    </tr>
  );
}

function usageText(line: PrintDrugLine): string | null {
  const parts = [
    routeLabel(line.duongDung, true),
    line.lieuDung?.trim() || null,
    line.soLanMoiNgay ? `ngày ${line.soLanMoiNgay} lần` : null,
    line.soNgayDung ? `trong ${line.soNgayDung} ngày` : null,
  ].filter(Boolean);
  const note = line.ghiChuSuDung?.trim();
  if (parts.length === 0) return note || null;
  return note ? `${parts.join(", ")}. ${note}` : parts.join(", ");
}

/**
 * A5 prescription laid out on Form I of Thông tư 26/2025/TT-BYT, Vietnamese only.
 * Fields the data does not hold (the 14-character prescription code, the latest fill
 * date, an e-prescription link) are left out; the visit code is printed instead.
 */
export const Prescription = forwardRef<HTMLDivElement, PrescriptionProps>(function Prescription(
  { data, printedAt },
  ref,
) {
  const { patient, guardian, visit } = data;
  const ketQua = data.ketQua;
  const address = clinicInfoValue(CLINIC_PRINT_INFO.address);
  const phone = clinicInfoValue(CLINIC_PRINT_INFO.phone);
  const child = isUnder72Months(patient.ngaySinh, visit.ngayKham);
  const age = ageLabel(patient.ngaySinh, visit.ngayKham, true);
  const birth = dmy(patient.ngaySinh);
  const sex = sexLabel(patient.gioiTinh, true);
  const weight = ketQua?.sinhHieu?.canNang;
  const contactPhone = patient.soDienThoai ?? guardian?.soDienThoai ?? null;
  const advice = ketQua?.ghiChu?.trim() || null;
  const followUp = dmy(ketQua?.ngayTaiKhamDeXuat);
  const drugs = ketQua?.donThuoc ?? [];

  return (
    <div ref={ref} className="pd-doc rx">
      <table className="rx-head">
        <tbody>
          <tr>
            <td>
              <p className="pd-clinic-name">{CLINIC_PRINT_INFO.name.vi}</p>
              {address && <p className="pd-clinic-meta">Địa chỉ: {address}</p>}
              {phone && <p className="pd-clinic-meta">Điện thoại: {phone}</p>}
            </td>
            <td className="rx-head-codes pd-small">
              {visit.maLuotKham && (
                <p>
                  Mã lượt khám: <span className="pd-mono">{visit.maLuotKham}</span>
                </p>
              )}
              {patient.maNguoiBenh && (
                <p>
                  Mã người bệnh: <span className="pd-mono">{patient.maNguoiBenh}</span>
                </p>
              )}
            </td>
          </tr>
        </tbody>
      </table>
      <hr className="pd-rule" />

      <h1 className="pd-title">Đơn thuốc</h1>

      <table className="pd-kv rx-patient">
        <tbody>
          <Row label="Họ tên">
            <strong className="rx-name">{patient.hoTen}</strong>
          </Row>
          {patient.cccd && (
            <Row label="Số định danh cá nhân/CCCD">
              <span className="pd-mono">{patient.cccd}</span>
            </Row>
          )}
          {birth && (
            <Row label="Ngày sinh">
              {birth}
              {age ? ` (${age})` : ""}
            </Row>
          )}
          {child && (
            <Row label="Cân nặng">{weight != null ? `${weight} kg` : <Dots />}</Row>
          )}
          {sex && <Row label="Giới tính">{sex}</Row>}
          {patient.soBaoHiemYTe && (
            <Row label="Mã số BHYT">
              <span className="pd-mono">{patient.soBaoHiemYTe}</span>
            </Row>
          )}
          {patient.diaChi && <Row label="Địa chỉ">{patient.diaChi}</Row>}
        </tbody>
      </table>

      <div className="rx-block">
        <p>
          <strong>Chẩn đoán: </strong>
          {ketQua?.chanDoan}
          {ketQua?.icdChinh && (
            <>
              {" "}
              (ICD-10: <span className="pd-mono">{ketQua.icdChinh.ma}</span>)
            </>
          )}
        </p>
        {ketQua?.chanDoanKemTheo?.trim() && <p>Kèm theo: {ketQua.chanDoanKemTheo}</p>}
      </div>

      <div className="rx-block">
        <p>
          <strong>Thuốc điều trị:</strong>
        </p>
        <ol className="rx-drugs">
          {drugs.map((line, index) => {
            const usage = usageText(line);
            return (
              <li key={`${line.tenThuoc}-${index}`} className="rx-drug">
                <table className="rx-drug-line">
                  <tbody>
                    <tr>
                      <td>
                        <strong>{drugTitle(line)}</strong>
                      </td>
                      <td className="rx-qty">
                        {line.soLuong != null &&
                          `SL: ${padQty(line.soLuong)}${line.donVi ? ` ${line.donVi}` : ""}`}
                      </td>
                    </tr>
                  </tbody>
                </table>
                {usage && <p className="rx-use">Cách dùng: {usage}</p>}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="rx-block">
        <p>
          <strong>Lời dặn: </strong>
          {!advice && !followUp && <Dots />}
        </p>
        {advice && <p className="rx-text">{advice}</p>}
        {followUp && <p>Tái khám ngày {followUp}.</p>}
      </div>

      <table className="rx-foot pd-keep">
        <tbody>
          <tr>
            <td className="pd-small">
              <p>Khám bệnh lại xin mang theo đơn này.</p>
              {contactPhone && (
                <p>
                  Số điện thoại liên hệ: <span className="pd-mono">{contactPhone}</span>
                </p>
              )}
              {child && (
                <p>Họ tên người đưa trẻ đến khám: {guardian?.hoTen ?? <Dots />}</p>
              )}
            </td>
            <td className="rx-sign">
              <p>{dateWords(visit.ngayKham)}</p>
              <p>
                <strong>Bác sĩ khám bệnh</strong>
              </p>
              <p className="pd-small">(Ký, ghi rõ họ tên)</p>
              <div className="rx-sign-space" />
              <p>{visit.bacSi ?? ""}</p>
            </td>
          </tr>
        </tbody>
      </table>

      <p className="pd-small pd-muted rx-stamp">In lúc {printStamp(printedAt)}</p>
    </div>
  );
});
