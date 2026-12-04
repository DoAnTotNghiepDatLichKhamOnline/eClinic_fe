import type { GioiTinh, QuanHeGiamHo } from "@/types/common.type";
import type { ExamResultRecordData } from "@/types/consultation.type";
import { nhanQuanHeGiamHo } from "@/utils/guardianRelationship";

type Bi = { vi: string; en: string };
export type PrintDrugLine = NonNullable<ExamResultRecordData["donThuoc"]>[number];

export const SEX: Record<GioiTinh, Bi> = {
  NAM: { vi: "Nam", en: "Male" },
  NU: { vi: "Nữ", en: "Female" },
  KHAC: { vi: "Khác", en: "Other" },
};

export const sexLabel = (value: GioiTinh | null, vi: boolean) =>
  value ? SEX[value][vi ? "vi" : "en"] : null;

export const relationLabel = (value: QuanHeGiamHo | null, vi: boolean) =>
  nhanQuanHeGiamHo(value, vi ? "vi" : "en");

/** Labels for the backend DuongDungThuoc enum. */
export const ROUTE_LABELS: Record<string, Bi> = {
  UONG: { vi: "Uống", en: "Oral" },
  NGAM_DUOI_LUOI: { vi: "Ngậm dưới lưỡi", en: "Sublingual" },
  TIEM: { vi: "Tiêm", en: "Injection" },
  BOI_NGOAI_DA: { vi: "Bôi ngoài da", en: "Topical" },
  NHO_MAT: { vi: "Nhỏ mắt", en: "Eye drops" },
  NHO_TAI: { vi: "Nhỏ tai", en: "Ear drops" },
  NHO_MUI: { vi: "Nhỏ mũi", en: "Nasal drops" },
  XIT_HIT: { vi: "Xịt/hít", en: "Inhaled" },
  DAT: { vi: "Đặt", en: "Suppository" },
  KHAC: { vi: "Khác", en: "Other" },
};

/** The route in words; an unknown (free-text) value prints as is, empty gives null. */
export function routeLabel(value: string | null | undefined, vi: boolean): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const label = ROUTE_LABELS[trimmed];
  return label ? label[vi ? "vi" : "en"] : trimmed;
}

const ymdParts = (value: string | null | undefined) => {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
  return match ? { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) } : null;
};

/** Whole years and months of age on the visit date; null without both dates. */
export function ageAt(
  dob: string | null | undefined,
  ngayKham: string | null | undefined,
): { years: number; months: number } | null {
  const birth = ymdParts(dob);
  const visit = ymdParts(ngayKham);
  if (!birth || !visit) return null;
  const months = (visit.y - birth.y) * 12 + (visit.m - birth.m) - (visit.d < birth.d ? 1 : 0);
  if (months < 0) return null;
  return { years: Math.floor(months / 12), months };
}

/** TT 26/2025: a child under 72 months gets age in months, weight and the guardian's name. */
export function isUnder72Months(dob: string | null | undefined, ngayKham: string | null | undefined) {
  const age = ageAt(dob, ngayKham);
  return age != null && age.months < 72;
}

export function ageLabel(
  dob: string | null | undefined,
  ngayKham: string | null | undefined,
  vi: boolean,
): string | null {
  const age = ageAt(dob, ngayKham);
  if (!age) return null;
  if (age.months < 72) return vi ? `${age.months} tháng tuổi` : `${age.months} months`;
  return vi ? `${age.years} tuổi` : `${age.years} y/o`;
}

/** Quantity with a leading zero below 10 (TT 26/2025). */
export const padQty = (n: number) => (n < 10 ? `0${n}` : String(n));

/** "hoạt chất (tên thuốc) hàm lượng", collapsed to the name when the two are equal. */
export function drugTitle(line: PrintDrugLine): string {
  const name = line.tenThuoc.trim();
  const generic = line.hoatChat?.trim();
  const base =
    generic && generic.toLowerCase() !== name.toLowerCase() ? `${generic} (${name})` : name;
  const strength = line.hamLuong?.trim();
  return strength ? `${base} ${strength}` : base;
}

const pad = (part: number) => String(part).padStart(2, "0");

/** "YYYY-MM-DD…" → "dd/mm/yyyy"; null when it does not parse. */
export function dmy(value: string | null | undefined): string | null {
  const parts = ymdParts(value);
  return parts ? `${pad(parts.d)}/${pad(parts.m)}/${parts.y}` : null;
}

/** "YYYY-MM-DDTHH:mm…" → "dd/mm/yyyy HH:mm" (time left out when absent). */
export function dmyHm(value: string | null | undefined): string | null {
  const date = dmy(value);
  if (!date) return null;
  const time = /T(\d{2}:\d{2})/.exec(value ?? "")?.[1];
  return time ? `${date} ${time}` : date;
}

/** "Ngày 16 tháng 04 năm 2026" */
export function dateWords(ymd: string): string {
  const parts = ymdParts(ymd);
  return parts ? `Ngày ${pad(parts.d)} tháng ${pad(parts.m)} năm ${parts.y}` : "Ngày …… tháng …… năm ……";
}

/** "HH:mm dd/MM/yyyy", the "printed at" line. */
export const printStamp = (date: Date) =>
  `${pad(date.getHours())}:${pad(date.getMinutes())} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
