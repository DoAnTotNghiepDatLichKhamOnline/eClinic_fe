import { Alert } from "antd";
import { CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { GioiTinh } from "@/types/common.type";
import type { SuaHoSoBenhNhanEMRRequest } from "@/types/consultation.type";
import type { CccdQrData } from "@/utils/cccdQr";
import { formatFullDate, toDateKey } from "@/utils/dateFormatting";
import {
  cccdScanWarnings,
  type CccdScanTarget,
  type CccdScanWarning,
} from "../cccdScan.utils";

/** Các trường của form hồ sơ mà mã QR CCCD điền được. */
export type CccdFormValues = Pick<
  SuaHoSoBenhNhanEMRRequest,
  "cccd" | "hoTen" | "ngaySinh" | "gioiTinh" | "diaChi" | "cccdGiamHo"
>;

interface CccdScanPreviewProps {
  scanned: CccdQrData;
  current: CccdFormValues;
  target: CccdScanTarget;
}

/** So khớp chữ: chuẩn hoá NFC, bỏ khoảng trắng thừa, không phân biệt hoa thường. */
const normalizeText = (value: string) =>
  value.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();

const genderLabel = (gioiTinh: GioiTinh | undefined, vi: boolean) => {
  if (!gioiTinh) return "";
  if (gioiTinh === "NAM") return vi ? "Nam" : "Male";
  if (gioiTinh === "NU") return vi ? "Nữ" : "Female";
  return vi ? "Khác" : "Other";
};

/** Câu cảnh báo cho từng mã của `cccdScanWarnings`. */
function warningText(warning: CccdScanWarning, lang: "vi" | "en") {
  const vi = lang === "vi";
  switch (warning.code) {
    case "adult-card-for-child":
      return vi
        ? `Thẻ của người ${warning.cardAge} tuổi, nhưng bệnh nhân mới ${warning.childAge} tuổi. Có thể đây là thẻ của người giám hộ: CCCD người giám hộ nhập ở ô riêng, không ghi vào hồ sơ của trẻ.`
        : `The card belongs to someone aged ${warning.cardAge}, but the patient is only ${warning.childAge}. It may be the guardian's card: the guardian's ID goes in its own field, not in the child's record.`;
    case "dob-far":
      return vi
        ? `Ngày sinh trên thẻ (${formatFullDate(warning.cardDob, lang)}) cách ngày sinh trong hồ sơ (${formatFullDate(warning.profileDob, lang)}) từ 2 năm trở lên. Kiểm tra lại đây có đúng thẻ của bệnh nhân không.`
        : `The date of birth on the card (${formatFullDate(warning.cardDob, lang)}) is 2 or more years from the one in the record (${formatFullDate(warning.profileDob, lang)}). Check that this is the patient's card.`;
    case "gender-differs":
      return vi
        ? `Giới tính trên thẻ (${genderLabel(warning.card, vi)}) khác giới tính trong hồ sơ (${genderLabel(warning.profile, vi)}).`
        : `The gender on the card (${genderLabel(warning.card, vi)}) differs from the record (${genderLabel(warning.profile, vi)}).`;
    case "child-own-card":
      return vi
        ? "Ngày sinh trên thẻ trùng ngày sinh của trẻ: đây có thể là CCCD của chính trẻ. Nếu đúng, đóng cửa sổ, bấm \"Trẻ đã có CCCD riêng?\" rồi quét lại."
        : "The date of birth on the card matches the child's: this may be the child's own ID card. If so, close this window, press \"Child has their own ID?\" and scan again.";
    case "guardian-under-18":
      return vi
        ? `Chủ thẻ mới ${warning.cardAge} tuổi, chưa đủ 18 tuổi để làm người giám hộ.`
        : `The card holder is only ${warning.cardAge}, under the age of 18 required for a guardian.`;
  }
}

type Row = { label: string; scanned: string; current: string; differs: boolean };

/** Bảng so sánh thông tin trên thẻ với giá trị đang có trong form; dòng khác nhau tô vàng. */
export function CccdScanPreview({ scanned, current, target }: CccdScanPreviewProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { guardianMode } = target;
  const warnings = cccdScanWarnings({ scanned, target, today: toDateKey(new Date()) });

  const exact = (a: string, b: string | null | undefined) => !b || a !== b;
  const loose = (a: string, b: string | null | undefined) =>
    !b || normalizeText(a) !== normalizeText(b);

  const rows: Row[] = guardianMode
    ? [
        {
          label: vi ? "Số CCCD người giám hộ" : "Guardian's national ID",
          scanned: scanned.cccd,
          current: current.cccdGiamHo ?? "",
          differs: exact(scanned.cccd, current.cccdGiamHo),
        },
        {
          label: vi ? "Họ tên người giám hộ" : "Guardian's name",
          scanned: scanned.hoTen,
          current: target.guardianName ?? "",
          differs: loose(scanned.hoTen, target.guardianName),
        },
      ]
    : [
        {
          label: vi ? "Số CCCD" : "National ID",
          scanned: scanned.cccd,
          current: current.cccd ?? "",
          differs: exact(scanned.cccd, current.cccd),
        },
        {
          label: vi ? "Họ và tên" : "Full name",
          scanned: scanned.hoTen,
          current: current.hoTen,
          differs: loose(scanned.hoTen, current.hoTen),
        },
        {
          label: vi ? "Ngày sinh" : "Date of birth",
          scanned: formatFullDate(scanned.ngaySinh, lang),
          current: current.ngaySinh ? formatFullDate(current.ngaySinh, lang) : "",
          differs: exact(scanned.ngaySinh, current.ngaySinh),
        },
        {
          label: vi ? "Giới tính" : "Gender",
          scanned: genderLabel(scanned.gioiTinh, vi),
          current: genderLabel(current.gioiTinh, vi),
          differs: exact(scanned.gioiTinh, current.gioiTinh),
        },
        {
          label: vi ? "Địa chỉ" : "Address",
          scanned: scanned.diaChi,
          current: current.diaChi ?? "",
          differs: loose(scanned.diaChi, current.diaChi),
        },
      ];

  const currentHeader = guardianMode
    ? vi
      ? "Trên lượt khám"
      : "On this visit"
    : vi
      ? "Đang trong form"
      : "In the form";

  return (
    <div className="space-y-3">
      {warnings.length > 0 && (
        <Alert
          type="warning"
          showIcon
          title={vi ? "Kiểm tra lại thẻ trước khi áp dụng" : "Check the card before applying"}
          description={
            <ul className="list-disc pl-4 space-y-1">
              {warnings.map((warning) => (
                <li key={warning.code}>{warningText(warning, lang)}</li>
              ))}
            </ul>
          }
        />
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200">
        <table className="w-full table-fixed text-left text-xs">
          <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-[26%] px-3 py-2">{vi ? "Thông tin" : "Field"}</th>
              <th className="px-3 py-2">{vi ? "Trên thẻ" : "On the card"}</th>
              <th className="px-3 py-2">{currentHeader}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.label} className={row.differs ? "bg-amber-50" : undefined}>
                <th scope="row" className="px-3 py-2 align-top font-semibold text-slate-600">
                  <span className="block">{row.label}</span>
                  {row.differs ? (
                    <span className="mt-1 inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      <TriangleAlert className="h-3 w-3" aria-hidden />
                      {vi ? "Khác" : "Differs"}
                    </span>
                  ) : (
                    <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
                      <CheckCircle2 className="h-3 w-3" aria-hidden />
                      {vi ? "Khớp" : "Matches"}
                    </span>
                  )}
                </th>
                <td className="break-words px-3 py-2 align-top font-semibold text-slate-900">
                  {row.scanned}
                </td>
                <td className="break-words px-3 py-2 align-top text-slate-600">
                  {row.current || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {guardianMode && (
        <p className="text-xs text-slate-500">
          {vi ? "Chủ thẻ: sinh " : "Card holder: born "}
          {formatFullDate(scanned.ngaySinh, lang)}, {genderLabel(scanned.gioiTinh, vi)}
        </p>
      )}

      {scanned.cmndCu && (
        <p className="text-xs text-slate-500">
          {vi ? "CMND cũ trên thẻ: " : "Old ID (CMND) on the card: "}
          <span className="font-semibold text-slate-700">{scanned.cmndCu}</span>
          {vi ? " (không lưu)" : " (not saved)"}
        </p>
      )}

      <p className="flex items-start gap-1.5 text-xs text-slate-600">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden />
        {guardianMode
          ? vi
            ? "\"Áp dụng\" chỉ điền số CCCD vào ô CCCD người giám hộ; họ tên, ngày sinh, giới tính và địa chỉ của trẻ giữ nguyên. Bấm \"Lưu hồ sơ bệnh nhân\" để lưu."
            : "\"Apply\" only fills the guardian's ID field; the child's name, date of birth, gender and address stay as they are. Press \"Save Patient\" to save."
          : vi
            ? "\"Áp dụng\" chỉ điền vào form, chưa lưu. Kiểm tra lại rồi bấm \"Lưu hồ sơ bệnh nhân\" để lưu."
            : "\"Apply\" only fills the form; nothing is saved yet. Check it, then press \"Save Patient\" to save."}
      </p>
    </div>
  );
}
