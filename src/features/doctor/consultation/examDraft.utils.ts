import type { DateDisplayLanguage } from "@/utils/dateFormatting";
import type {
  BanNhapKhamResponse,
  ExamFormSnapshot,
  ExamVitals,
} from "@/types/consultation.type";

export type { ExamFormSnapshot, ExamVitals };

export interface ExamDraft {
  /** Time of the last save (server `ngayCapNhat`). */
  savedAt: string;
  /** `ketQua.phienBan` at save time; null when the visit had no saved result yet. */
  basePhienBan: number | null;
  data: ExamFormSnapshot;
}

export const examDraftQueryKey = (id: number) => ["consultation", "exam-draft", id] as const;

const LEGACY_DRAFT_PREFIX = "eclinic_exam_draft:";

const EMPTY_VITALS: ExamVitals = {
  mach: "",
  nhietDo: "",
  huyetApTamThu: "",
  huyetApTamTruong: "",
  nhipTho: "",
  canNang: "",
  chieuCao: "",
};

const EMPTY_SNAPSHOT: ExamFormSnapshot = {
  lyDoKham: "",
  khamLamSang: "",
  chanDoan: "",
  chanDoanKemTheo: "",
  ghiChu: "",
  ngayTaiKhamDeXuat: "",
  lyDoSua: "",
  vitals: EMPTY_VITALS,
  icdKeyword: "",
  selectedIcd: null,
  prescriptionRows: [],
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * The server draft as the form uses it; null for no draft or one this version of the
 * form cannot read. Missing fields fall back to the empty form values.
 */
export function toExamDraft(res: BanNhapKhamResponse | null | undefined): ExamDraft | null {
  const duLieu = res?.duLieu;
  if (!res || !isObject(duLieu) || duLieu.v !== 1) return null;
  const data = duLieu.data;
  if (!isObject(data) || !isObject(data.vitals) || !Array.isArray(data.prescriptionRows)) {
    return null;
  }
  return {
    savedAt: res.ngayCapNhat,
    basePhienBan: res.phienBanNen,
    data: {
      ...EMPTY_SNAPSHOT,
      ...(data as Partial<ExamFormSnapshot>),
      vitals: { ...EMPTY_VITALS, ...(data.vitals as Partial<ExamVitals>) },
    },
  };
}

/** Removes the drafts the old version kept in this browser: they hold patient data. */
export function removeLegacyLocalDrafts() {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key?.startsWith(LEGACY_DRAFT_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage unavailable (private mode): nothing to remove.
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
