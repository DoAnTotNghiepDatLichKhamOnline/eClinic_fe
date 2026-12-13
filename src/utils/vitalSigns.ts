import type { SinhHieu } from "@/types/consultation.type";

export type VitalKey =
  | "huyetAp"
  | "mach"
  | "nhietDo"
  | "nhipTho"
  | "canNang"
  | "chieuCao";

export interface VitalField {
  key: VitalKey;
  vi: string;
  en: string;
  unitVi: string;
  unitEn: string;
}

/** Vitals in grid order. Blood pressure is shown as systolic/diastolic. */
export const VITAL_FIELDS: VitalField[] = [
  { key: "huyetAp", vi: "Huyết áp", en: "Blood pressure", unitVi: "mmHg", unitEn: "mmHg" },
  { key: "mach", vi: "Mạch", en: "Pulse", unitVi: "lần/phút", unitEn: "bpm" },
  { key: "nhietDo", vi: "Nhiệt độ", en: "Temperature", unitVi: "°C", unitEn: "°C" },
  { key: "nhipTho", vi: "Nhịp thở", en: "Respiration", unitVi: "lần/phút", unitEn: "breaths/min" },
  { key: "canNang", vi: "Cân nặng", en: "Weight", unitVi: "kg", unitEn: "kg" },
  { key: "chieuCao", vi: "Chiều cao", en: "Height", unitVi: "cm", unitEn: "cm" },
];

/**
 * Adult (18+) resting reference ranges, inclusive. Paediatric ranges vary by age and the
 * record holds none, so no flag is shown under 18. Weight and height are never flagged.
 * Blood pressure: H when systolic ≥ 140 or diastolic ≥ 90; L when systolic < 90 or diastolic < 60.
 */
const ADULT_RANGES = {
  mach: { min: 60, max: 100 },
  nhietDo: { min: 36.0, max: 37.5 },
  nhipTho: { min: 12, max: 20 },
  huyetAp: { systolicHigh: 140, diastolicHigh: 90, systolicLow: 90, diastolicLow: 60 },
} as const;

const ADULT_AGE = 18;

/** Formatted value of one vital, or null when it was not measured. */
export function vitalValue(key: VitalKey, sinhHieu: SinhHieu): string | null {
  if (key === "huyetAp") {
    const { huyetApTamThu: sys, huyetApTamTruong: dia } = sinhHieu;
    return sys != null && dia != null ? `${sys}/${dia}` : null;
  }
  const value = sinhHieu[key];
  return value != null ? String(value) : null;
}

/** "H" or "L" when an adult value is outside its reference range; null otherwise. */
export function vitalFlag(
  key: VitalKey,
  sinhHieu: SinhHieu,
  ageYears: number | null | undefined,
): "H" | "L" | null {
  if (ageYears == null || ageYears < ADULT_AGE) return null;
  if (key === "huyetAp") {
    const { huyetApTamThu: sys, huyetApTamTruong: dia } = sinhHieu;
    if (sys == null || dia == null) return null;
    const bp = ADULT_RANGES.huyetAp;
    if (sys >= bp.systolicHigh || dia >= bp.diastolicHigh) return "H";
    if (sys < bp.systolicLow || dia < bp.diastolicLow) return "L";
    return null;
  }
  if (key === "canNang" || key === "chieuCao") return null;
  const value = sinhHieu[key];
  if (value == null) return null;
  const range = ADULT_RANGES[key];
  if (value > range.max) return "H";
  if (value < range.min) return "L";
  return null;
}
