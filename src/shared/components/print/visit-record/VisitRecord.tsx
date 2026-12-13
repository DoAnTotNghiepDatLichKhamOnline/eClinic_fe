import { Fragment, forwardRef, type ReactNode } from "react";
import type { ExamResultRecordData } from "@/types/consultation.type";
import { VITAL_FIELDS, vitalFlag, vitalValue } from "@/utils/vitalSigns";
import { PrintClinicHeader } from "../PrintClinicHeader";
import type { PrintVisitData } from "../visit/printVisitData";
import {
  ageAt,
  ageLabel,
  dateWords,
  dmy,
  dmyHm,
  drugTitle,
  padQty,
  printStamp,
  relationLabel,
  routeLabel,
  sexLabel,
} from "../visit/printVisitFormat";

export interface VisitRecordProps {
  visits: PrintVisitData[];
  vi: boolean;
  printedAt: Date;
}

type Cell = [label: string, value: ReactNode];

const has = (value: ReactNode) => value != null && value !== "" && value !== false;

/** A row of two label/value pairs; a pair without a value leaves its cells empty. */
function GridRow({ left, right }: { left: Cell; right?: Cell }) {
  const pairs = [left, right].filter((pair): pair is Cell => !!pair && has(pair[1]));
  if (pairs.length === 0) return null;
  return (
    <tr>
      {pairs.map(([label, value]) => (
        <Fragment key={label}>
          <th scope="row">{label}</th>
          <td>{value}</td>
        </Fragment>
      ))}
      {pairs.length === 1 && right && (
        <>
          <th />
          <td />
        </>
      )}
    </tr>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rec-section">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rec-empty">{children}</p>;
}

function Vitals({ ketQua, ageYears, vi }: { ketQua: ExamResultRecordData; ageYears: number | null; vi: boolean }) {
  const sinhHieu = ketQua.sinhHieu;
  if (!sinhHieu) return <Empty>{vi ? "Không ghi nhận" : "Not recorded"}</Empty>;
  return (
    <table className="rec-vitals">
      <thead>
        <tr>
          {VITAL_FIELDS.map((field) => (
            <th key={field.key} scope="col">
              {vi ? field.vi : field.en} ({vi ? field.unitVi : field.unitEn})
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {VITAL_FIELDS.map((field) => {
            const value = vitalValue(field.key, sinhHieu);
            const flag = value ? vitalFlag(field.key, sinhHieu, ageYears) : null;
            const flagText =
              flag === "H" ? (vi ? "Cao" : "High") : flag === "L" ? (vi ? "Thấp" : "Low") : null;
            return (
              <td key={field.key}>
                {value ?? "—"}
                {flagText && <strong> ({flagText})</strong>}
              </td>
            );
          })}
        </tr>
      </tbody>
    </table>
  );
}

function Drugs({ ketQua, vi }: { ketQua: ExamResultRecordData; vi: boolean }) {
  const lines = ketQua.donThuoc;
  if (lines == null) return <Empty>{vi ? "Không ghi nhận" : "Not recorded"}</Empty>;
  if (lines.length === 0) return <p>{vi ? "Không kê đơn" : "No prescription"}</p>;
  return (
    <table className="rec-rx">
      <thead>
        <tr>
          <th scope="col">#</th>
          <th scope="col">{vi ? "Thuốc & hàm lượng" : "Drug & strength"}</th>
          <th scope="col">{vi ? "Đường dùng" : "Route"}</th>
          <th scope="col">{vi ? "Liều dùng" : "Dose"}</th>
          <th scope="col">{vi ? "Lần/ngày" : "Times/day"}</th>
          <th scope="col">{vi ? "Số ngày" : "Days"}</th>
          <th scope="col">{vi ? "Số lượng" : "Quantity"}</th>
          <th scope="col">{vi ? "Ghi chú" : "Notes"}</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line, index) => (
          <tr key={`${line.tenThuoc}-${index}`}>
            <td>{index + 1}</td>
            <td>{drugTitle(line)}</td>
            <td>{routeLabel(line.duongDung, vi) ?? ""}</td>
            <td>{line.lieuDung ?? ""}</td>
            <td>{line.soLanMoiNgay ?? ""}</td>
            <td>{line.soNgayDung ?? ""}</td>
            <td>
              {line.soLuong != null
                ? `${padQty(line.soLuong)}${line.donVi ? ` ${line.donVi}` : ""}`
                : ""}
            </td>
            <td>{line.ghiChuSuDung ?? ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function VisitSection({ data, vi, printedAt }: { data: PrintVisitData; vi: boolean; printedAt: Date }) {
  const { patient, guardian, visit, ketQua } = data;
  const t = (viText: string, enText: string) => (vi ? viText : enText);
  const notRecorded = <Empty>{t("Không ghi nhận", "Not recorded")}</Empty>;
  const text = (value: string | null | undefined) =>
    value?.trim() ? <p className="rec-text">{value}</p> : notRecorded;

  const birth = dmy(patient.ngaySinh);
  const age = ageLabel(patient.ngaySinh, visit.ngayKham, vi);
  const ageYears = ageAt(patient.ngaySinh, visit.ngayKham)?.years ?? null;
  const visitTime = [dmy(visit.ngayKham), visit.gioKham].filter(Boolean).join(" ");
  const codes = [
    visit.maLuotKham ? `${t("Mã lượt khám", "Visit code")} ${visit.maLuotKham}` : null,
    visit.maTraCuu ? `${t("Mã tra cứu", "Ticket code")} ${visit.maTraCuu}` : null,
  ].filter(Boolean);
  const guardianText = guardian
    ? [
        guardian.hoTen,
        relationLabel(guardian.quanHe, vi),
        guardian.soDienThoai,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;
  const edited = dmyHm(data.editedAt);

  return (
    <section className="rec-visit">
      <PrintClinicHeader vi={vi} />
      <h1 className="pd-title">{t("Hồ sơ khám bệnh", "Visit record")}</h1>
      {codes.length > 0 && <p className="pd-small rec-codes">{codes.join(" · ")}</p>}

      <table className="rec-info">
        <tbody>
          <GridRow
            left={[t("Họ tên", "Name"), <strong>{patient.hoTen}</strong>]}
            right={[
              t("Mã người bệnh", "Patient code"),
              patient.maNguoiBenh && <span className="pd-mono">{patient.maNguoiBenh}</span>,
            ]}
          />
          <GridRow
            left={[t("Ngày sinh", "Date of birth"), birth && `${birth}${age ? ` (${age})` : ""}`]}
            right={[t("Giới tính", "Sex"), sexLabel(patient.gioiTinh, vi)]}
          />
          <GridRow
            left={["CCCD", patient.cccd && <span className="pd-mono">{patient.cccd}</span>]}
            right={[
              t("Mã số BHYT", "Health insurance no."),
              patient.soBaoHiemYTe && <span className="pd-mono">{patient.soBaoHiemYTe}</span>,
            ]}
          />
          <GridRow
            left={[t("Điện thoại", "Phone"), patient.soDienThoai]}
            right={[t("Địa chỉ", "Address"), patient.diaChi]}
          />
          {guardianText && (
            <tr>
              <th scope="row">{t("Người giám hộ", "Guardian")}</th>
              <td colSpan={3}>{guardianText}</td>
            </tr>
          )}
          <GridRow
            left={[t("Thời gian khám", "Visit time"), visitTime]}
            right={[t("Bác sĩ", "Doctor"), visit.bacSi]}
          />
          <GridRow
            left={[t("Chuyên khoa", "Specialty"), visit.chuyenKhoa]}
            right={[t("Phòng khám", "Room"), visit.phongKham]}
          />
        </tbody>
      </table>

      {!ketQua ? (
        <p className="rec-section">
          {t("Lượt khám này chưa có kết quả khám.", "This visit has no examination result yet.")}
        </p>
      ) : (
        <>
          <Section title={t("Lý do khám", "Reason for visit")}>{text(ketQua.lyDoKham)}</Section>
          <Section title={t("Sinh hiệu", "Vital signs")}>
            <Vitals ketQua={ketQua} ageYears={ageYears} vi={vi} />
          </Section>
          <Section title={t("Khám lâm sàng", "Examination")}>{text(ketQua.khamLamSang)}</Section>
          <Section title={t("Chẩn đoán", "Diagnosis")}>
            {ketQua.chanDoan?.trim() || ketQua.icdChinh ? (
              <>
                <p className="rec-text">
                  <strong>{t("Chính:", "Primary:")}</strong> {ketQua.chanDoan}
                </p>
                {ketQua.icdChinh ? (
                  <p>
                    ICD-10: <span className="pd-mono">{ketQua.icdChinh.ma}</span> —{" "}
                    {ketQua.icdChinh.ten}
                  </p>
                ) : (
                  <p className="rec-empty">{t("Chưa gán mã ICD-10", "No ICD-10 code assigned")}</p>
                )}
                {ketQua.chanDoanKemTheo?.trim() && (
                  <p className="rec-text">
                    {t("Kèm theo:", "Secondary:")} {ketQua.chanDoanKemTheo}
                  </p>
                )}
              </>
            ) : (
              notRecorded
            )}
          </Section>
          <Section title={t("Đơn thuốc", "Prescription")}>
            <Drugs ketQua={ketQua} vi={vi} />
          </Section>
          <Section title={t("Lời dặn", "Advice")}>{text(ketQua.ghiChu)}</Section>
          <Section title={t("Tái khám", "Follow-up")}>
            <p>{dmy(ketQua.ngayTaiKhamDeXuat) ?? t("Không hẹn tái khám", "No follow-up")}</p>
          </Section>

          {edited && (
            <p className="pd-small rec-edited">
              {t(`Hồ sơ đã chỉnh sửa, lần cuối ${edited}`, `Record edited, last ${edited}`)}
            </p>
          )}

          <table className="rec-sign pd-keep">
            <tbody>
              <tr>
                <td />
                <td className="rec-sign-cell">
                  <p>{vi ? dateWords(visit.ngayKham) : (dmy(visit.ngayKham) ?? "")}</p>
                  <p>
                    <strong>{t("Bác sĩ khám bệnh", "Examining doctor")}</strong>
                  </p>
                  <div className="rec-sign-space" />
                  <p>{visit.bacSi ?? ""}</p>
                </td>
              </tr>
            </tbody>
          </table>
        </>
      )}

      <p className="pd-small pd-muted rec-stamp">
        {t("In lúc", "Printed")} {printStamp(printedAt)}
      </p>
    </section>
  );
}

/** A4 exam record: one section per visit, each visit after the first on a new page. */
export const VisitRecord = forwardRef<HTMLDivElement, VisitRecordProps>(function VisitRecord(
  { visits, vi, printedAt },
  ref,
) {
  return (
    <div ref={ref} className="pd-doc rec">
      {visits.map((data, index) => (
        <VisitSection
          key={`${data.visit.maLuotKham ?? data.visit.maTraCuu ?? "visit"}-${index}`}
          data={data}
          vi={vi}
          printedAt={printedAt}
        />
      ))}
    </div>
  );
});
