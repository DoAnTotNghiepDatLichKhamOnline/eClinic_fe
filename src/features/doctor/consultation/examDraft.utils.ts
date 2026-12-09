import type { DateDisplayLanguage } from "@/utils/dateFormatting";
import type { DongThuocChiTiet, Icd10Item } from "@/types/consultation.type";

/** Sinh hiệu dạng chuỗi, đúng như ô nhập trên form. */
export interface ExamVitals {
  mach: string;
  nhietDo: string;
  huyetApTamThu: string;
  huyetApTamTruong: string;
  nhipTho: string;
  canNang: string;
  chieuCao: string;
}

/** Toàn bộ dữ liệu form khám mà bản nháp lưu và khôi phục. */
export interface ExamFormSnapshot {
  lyDoKham: string;
  khamLamSang: string;
  chanDoan: string;
  chanDoanKemTheo: string;
  ghiChu: string;
  ngayTaiKhamDeXuat: string;
  lyDoSua: string;
  vitals: ExamVitals;
  icdKeyword: string;
  selectedIcd: Icd10Item | null;
  prescriptionRows: DongThuocChiTiet[];
}

export interface ExamDraft {
  v: 1;
  /** ISO time of the save. */
  savedAt: string;
  /** `ketQua.phienBan` at save time; null when the visit had no saved result yet. */
  basePhienBan: number | null;
  data: ExamFormSnapshot;
}

export const EXAM_DRAFT_PREFIX = "eclinic_exam_draft:";
export const EXAM_DRAFT_MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;

export const examDraftKey = (doctorId: string, appointmentId: number) =>
  `${EXAM_DRAFT_PREFIX}${doctorId}:${appointmentId}`;

export function removeExamDraft(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage unavailable (private mode): nothing to remove.
  }
}

function parseExamDraft(raw: string | null): ExamDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ExamDraft> | null;
    if (!parsed || parsed.v !== 1 || !parsed.data || typeof parsed.savedAt !== "string") {
      return null;
    }
    return parsed as ExamDraft;
  } catch {
    return null;
  }
}

export function isExamDraftExpired(draft: ExamDraft, maxAgeMs = EXAM_DRAFT_MAX_AGE_MS) {
  const savedAt = new Date(draft.savedAt).getTime();
  return Number.isNaN(savedAt) || Date.now() - savedAt > maxAgeMs;
}

/** Reads a draft; a corrupt or unknown-version entry is removed and treated as none. */
export function readExamDraft(key: string): ExamDraft | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return null;
  }
  if (raw === null) return null;
  const draft = parseExamDraft(raw);
  if (!draft) removeExamDraft(key);
  return draft;
}

/** Returns false when the browser refuses the write (quota, private mode). */
export function writeExamDraft(key: string, draft: ExamDraft): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

/** Removes every exam draft that is unparsable or older than `maxAgeMs`. */
export function pruneExamDrafts(maxAgeMs = EXAM_DRAFT_MAX_AGE_MS) {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key?.startsWith(EXAM_DRAFT_PREFIX)) keys.push(key);
    }
    for (const key of keys) {
      const draft = parseExamDraft(localStorage.getItem(key));
      if (!draft || isExamDraftExpired(draft, maxAgeMs)) localStorage.removeItem(key);
    }
  } catch {
    // Storage unavailable: nothing to prune.
  }
}

/** `HH:mm` for a draft from today, otherwise `HH:mm dd/MM`. */
export function formatDraftTime(iso: string, lang: DateDisplayLanguage): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const locale = lang === "vi" ? "vi-VN" : "en-US";
  const time = date.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  if (date.toDateString() === new Date().toDateString()) return time;
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${time} ${day}/${month}`;
}
