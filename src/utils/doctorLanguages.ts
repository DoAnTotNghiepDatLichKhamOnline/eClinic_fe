/** Languages a doctor can consult in, stored as ISO 639 codes (`bac_si.ngon_ngu_kham`). */
export const DOCTOR_LANGUAGE_OPTIONS: { code: string; labelVi: string; labelEn: string }[] = [
  { code: "vi", labelVi: "Tiếng Việt", labelEn: "Vietnamese" },
  { code: "en", labelVi: "Tiếng Anh", labelEn: "English" },
  { code: "fr", labelVi: "Tiếng Pháp", labelEn: "French" },
  { code: "zh", labelVi: "Tiếng Trung", labelEn: "Chinese" },
  { code: "ja", labelVi: "Tiếng Nhật", labelEn: "Japanese" },
  { code: "ko", labelVi: "Tiếng Hàn", labelEn: "Korean" },
  { code: "de", labelVi: "Tiếng Đức", labelEn: "German" },
  { code: "ru", labelVi: "Tiếng Nga", labelEn: "Russian" },
];

/** Human label of a language code; a code outside the list is shown as is. */
export function getDoctorLanguageLabel(code: string, vi: boolean): string {
  const found = DOCTOR_LANGUAGE_OPTIONS.find(
    (option) => option.code.toLowerCase() === code.toLowerCase(),
  );
  if (!found) return code;
  return vi ? found.labelVi : found.labelEn;
}
