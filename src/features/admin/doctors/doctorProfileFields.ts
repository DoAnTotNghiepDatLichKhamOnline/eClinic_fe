import type { CapNhatHoSoBacSiRequest, CapNhatHoSoBacSiToiRequest } from "@/types/catalog.type";

/**
 * Every profile field the admin save sends. The backend overwrites all of them on each save,
 * so `Required` makes the compiler insist that `readProfileFields` returns every key.
 */
export type ProfileFieldsValue = Required<Omit<CapNhatHoSoBacSiRequest, "phienBan">>;
export type ProfileFieldName = keyof ProfileFieldsValue;
export type ProfileFieldErrors = Partial<Record<ProfileFieldName, string>>;

export type ProfileFieldKind = "text" | "number" | "textarea" | "lines" | "date" | "languages";

export type ProfileSectionId =
  | "degree"
  | "intro"
  | "expertise"
  | "awards"
  | "license"
  | "credentials"
  | "languages";

interface Bilingual {
  vi: string;
  en: string;
}

export interface ProfileFieldDef {
  name: ProfileFieldName;
  label: Bilingual;
  kind: ProfileFieldKind;
  section: ProfileSectionId;
  /** Character limit of a scalar field, from `CapNhatHoSoBacSiRequest.java`. */
  maxLength?: number;
  hint?: Bilingual;
  /** Spans both columns. */
  fullWidth?: boolean;
  /** Note rendered in the cell beside this field, so the next VI/EN pair stays on one row. */
  aside?: Bilingual;
}

/** `GioiHanHoSoBacSi`: per list, and for the languages. */
export const MAX_LIST_ITEMS = 20;
export const MAX_LIST_ITEM_LENGTH = 300;
export const MAX_LANGUAGES = 10;
export const MIN_PRACTICE_YEAR = 1950;

const LINES_HINT: Bilingual = {
  vi: `Mỗi dòng một mục, tối đa ${MAX_LIST_ITEMS} mục`,
  en: `One item per line, up to ${MAX_LIST_ITEMS}`,
};

export const PROFILE_SECTIONS: { id: ProfileSectionId; title: Bilingual }[] = [
  { id: "degree", title: { vi: "Học vị & chức vụ", en: "Degree & position" } },
  { id: "intro", title: { vi: "Giới thiệu", en: "Introduction" } },
  { id: "expertise", title: { vi: "Chuyên môn", en: "Expertise" } },
  { id: "awards", title: { vi: "Giải thưởng & nghiên cứu", en: "Awards & research" } },
  { id: "license", title: { vi: "Giấy phép hành nghề", en: "Practice license" } },
  { id: "credentials", title: { vi: "Chứng chỉ & văn bằng", en: "Certifications" } },
  { id: "languages", title: { vi: "Ngôn ngữ khám", en: "Consultation languages" } },
];

/** In grid order: VI in the left column, EN in the right. */
export const PROFILE_FIELDS: ProfileFieldDef[] = [
  { name: "hocVi", section: "degree", kind: "text", maxLength: 100, label: { vi: "Học vị (Học hàm)", en: "Academic Degree" } },
  { name: "namBatDauHanhNghe", section: "degree", kind: "number", label: { vi: "Năm bắt đầu hành nghề", en: "Practice Start Year" } },
  { name: "chucVu", section: "degree", kind: "text", maxLength: 150, label: { vi: "Chức vụ (VI)", en: "Position (VI)" } },
  { name: "chucVuEn", section: "degree", kind: "text", maxLength: 150, label: { vi: "Chức vụ (EN)", en: "Position (EN)" } },

  {
    name: "gioiThieuNgan",
    section: "intro",
    kind: "text",
    maxLength: 300,
    label: { vi: "Giới thiệu ngắn (VI)", en: "Short Bio (VI)" },
    hint: { vi: "Hiện trên thẻ bác sĩ", en: "Shown on the doctor card" },
  },
  {
    name: "gioiThieuNganEn",
    section: "intro",
    kind: "text",
    maxLength: 300,
    label: { vi: "Giới thiệu ngắn (EN)", en: "Short Bio (EN)" },
    hint: { vi: "Hiện trên thẻ bác sĩ", en: "Shown on the doctor card" },
  },
  { name: "tieuSu", section: "intro", kind: "textarea", maxLength: 5000, label: { vi: "Tiểu sử chuyên môn (VI)", en: "Biography (VI)" } },
  { name: "tieuSuEn", section: "intro", kind: "textarea", maxLength: 5000, label: { vi: "Tiểu sử chuyên môn (EN)", en: "Biography (EN)" } },

  { name: "quaTrinhDaoTao", section: "expertise", kind: "lines", label: { vi: "Quá trình đào tạo (VI)", en: "Education & Training (VI)" } },
  { name: "quaTrinhDaoTaoEn", section: "expertise", kind: "lines", label: { vi: "Quá trình đào tạo (EN)", en: "Education & Training (EN)" } },
  { name: "quaTrinhCongTac", section: "expertise", kind: "lines", label: { vi: "Quá trình công tác (VI)", en: "Work Experience (VI)" } },
  { name: "quaTrinhCongTacEn", section: "expertise", kind: "lines", label: { vi: "Quá trình công tác (EN)", en: "Work Experience (EN)" } },
  { name: "linhVucKhamChua", section: "expertise", kind: "lines", label: { vi: "Lĩnh vực khám chữa bệnh (VI)", en: "Clinical Expertise (VI)" } },
  { name: "linhVucKhamChuaEn", section: "expertise", kind: "lines", label: { vi: "Lĩnh vực khám chữa bệnh (EN)", en: "Clinical Expertise (EN)" } },

  { name: "giaiThuong", section: "awards", kind: "lines", label: { vi: "Giải thưởng (VI)", en: "Awards (VI)" } },
  { name: "giaiThuongEn", section: "awards", kind: "lines", label: { vi: "Giải thưởng (EN)", en: "Awards (EN)" } },
  { name: "congTrinhNghienCuu", section: "awards", kind: "lines", label: { vi: "Công trình nghiên cứu (VI)", en: "Research & Publications (VI)" } },
  { name: "congTrinhNghienCuuEn", section: "awards", kind: "lines", label: { vi: "Công trình nghiên cứu (EN)", en: "Research & Publications (EN)" } },

  {
    name: "ngayCapGiayPhep",
    section: "license",
    kind: "date",
    label: { vi: "Ngày cấp giấy phép", en: "License Issue Date" },
    aside: {
      vi: "Số giấy phép hành nghề được sửa ở mục “Thông tin cơ bản”.",
      en: "The license number is edited under “Basic Information”.",
    },
  },
  { name: "noiCapGiayPhep", section: "license", kind: "text", maxLength: 200, label: { vi: "Nơi cấp giấy phép (VI)", en: "Issuing Authority (VI)" } },
  { name: "noiCapGiayPhepEn", section: "license", kind: "text", maxLength: 200, label: { vi: "Nơi cấp giấy phép (EN)", en: "Issuing Authority (EN)" } },
  { name: "phamViHanhNghe", section: "license", kind: "textarea", maxLength: 500, label: { vi: "Phạm vi hành nghề (VI)", en: "Scope of Practice (VI)" } },
  { name: "phamViHanhNgheEn", section: "license", kind: "textarea", maxLength: 500, label: { vi: "Phạm vi hành nghề (EN)", en: "Scope of Practice (EN)" } },

  { name: "chungChi", section: "credentials", kind: "lines", label: { vi: "Chứng chỉ / Văn bằng (VI)", en: "Certifications (VI)" } },
  { name: "chungChiEn", section: "credentials", kind: "lines", label: { vi: "Chứng chỉ / Văn bằng (EN)", en: "Certifications (EN)" } },

  {
    name: "ngonNguKham",
    section: "languages",
    kind: "languages",
    fullWidth: true,
    label: { vi: "Ngôn ngữ khám", en: "Consultation Languages" },
  },
];

/** The sections a doctor edits on their own profile; the rest (degree, license, certificates) is admin-only. */
export const SELF_EDITABLE_SECTIONS: ProfileSectionId[] = ["intro", "expertise", "awards", "languages"];

export type SelfProfileFieldsValue = Required<Omit<CapNhatHoSoBacSiToiRequest, "phienBan">>;

/**
 * The doctor's own save: exactly the keys of `CapNhatHoSoCuaToiRequest`. The backend overwrites
 * each one, so `Required` makes the compiler insist on every key.
 */
export function pickSelfProfileFields(value: ProfileFieldsValue): SelfProfileFieldsValue {
  return {
    gioiThieuNgan: value.gioiThieuNgan,
    gioiThieuNganEn: value.gioiThieuNganEn,
    tieuSu: value.tieuSu,
    tieuSuEn: value.tieuSuEn,
    ngonNguKham: value.ngonNguKham,
    quaTrinhDaoTao: value.quaTrinhDaoTao,
    quaTrinhDaoTaoEn: value.quaTrinhDaoTaoEn,
    quaTrinhCongTac: value.quaTrinhCongTac,
    quaTrinhCongTacEn: value.quaTrinhCongTacEn,
    linhVucKhamChua: value.linhVucKhamChua,
    linhVucKhamChuaEn: value.linhVucKhamChuaEn,
    giaiThuong: value.giaiThuong,
    giaiThuongEn: value.giaiThuongEn,
    congTrinhNghienCuu: value.congTrinhNghienCuu,
    congTrinhNghienCuuEn: value.congTrinhNghienCuuEn,
  };
}

export const getFieldHint = (field: ProfileFieldDef): Bilingual | undefined =>
  field.hint ?? (field.kind === "lines" ? LINES_HINT : undefined);

/** Local "YYYY-MM-DD" of today, the latest allowed license date. */
export const todayIso = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Form submission turns textarea line breaks into CRLF; store plain LF. */
const normalizeNewlines = (text: string) => text.replace(/\r\n?/g, "\n");

/**
 * Reads the profile fields of a form. Every key is always present: the backend overwrites
 * each one on save, so a missing key would erase what is stored.
 */
export function readProfileFields(form: FormData): ProfileFieldsValue {
  const text = (name: ProfileFieldName) => {
    const value = normalizeNewlines(String(form.get(name) ?? "")).trim();
    return value || null;
  };
  const lines = (name: ProfileFieldName) =>
    normalizeNewlines(String(form.get(name) ?? ""))
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  const year = text("namBatDauHanhNghe");

  return {
    hocVi: text("hocVi"),
    chucVu: text("chucVu"),
    chucVuEn: text("chucVuEn"),
    namBatDauHanhNghe: year === null ? null : Number(year),
    ngayCapGiayPhep: text("ngayCapGiayPhep"),
    noiCapGiayPhep: text("noiCapGiayPhep"),
    noiCapGiayPhepEn: text("noiCapGiayPhepEn"),
    phamViHanhNghe: text("phamViHanhNghe"),
    phamViHanhNgheEn: text("phamViHanhNgheEn"),
    gioiThieuNgan: text("gioiThieuNgan"),
    gioiThieuNganEn: text("gioiThieuNganEn"),
    tieuSu: text("tieuSu"),
    tieuSuEn: text("tieuSuEn"),
    ngonNguKham: form.getAll("ngonNguKham").map(String),
    quaTrinhDaoTao: lines("quaTrinhDaoTao"),
    quaTrinhDaoTaoEn: lines("quaTrinhDaoTaoEn"),
    quaTrinhCongTac: lines("quaTrinhCongTac"),
    quaTrinhCongTacEn: lines("quaTrinhCongTacEn"),
    linhVucKhamChua: lines("linhVucKhamChua"),
    linhVucKhamChuaEn: lines("linhVucKhamChuaEn"),
    giaiThuong: lines("giaiThuong"),
    giaiThuongEn: lines("giaiThuongEn"),
    congTrinhNghienCuu: lines("congTrinhNghienCuu"),
    congTrinhNghienCuuEn: lines("congTrinhNghienCuuEn"),
    chungChi: lines("chungChi"),
    chungChiEn: lines("chungChiEn"),
  };
}

/** The checks of `CapNhatHoSoBacSiRequest.java`, run before sending so errors sit next to their fields. */
export function validateProfileFields(value: ProfileFieldsValue, vi: boolean): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};
  const thisYear = new Date().getFullYear();

  for (const field of PROFILE_FIELDS) {
    const current = value[field.name];
    if (field.kind === "lines" && Array.isArray(current)) {
      const tooLong = current.findIndex((item) => item.length > MAX_LIST_ITEM_LENGTH);
      if (current.length > MAX_LIST_ITEMS) {
        errors[field.name] = vi
          ? `Tối đa ${MAX_LIST_ITEMS} mục (đang có ${current.length}).`
          : `Up to ${MAX_LIST_ITEMS} items (now ${current.length}).`;
      } else if (tooLong >= 0) {
        errors[field.name] = vi
          ? `Mỗi mục tối đa ${MAX_LIST_ITEM_LENGTH} ký tự (mục ${tooLong + 1} đang có ${current[tooLong].length}).`
          : `Each item takes up to ${MAX_LIST_ITEM_LENGTH} characters (item ${tooLong + 1} has ${current[tooLong].length}).`;
      }
    } else if (field.maxLength && typeof current === "string" && current.length > field.maxLength) {
      errors[field.name] = vi
        ? `Tối đa ${field.maxLength} ký tự (đang có ${current.length}).`
        : `Up to ${field.maxLength} characters (now ${current.length}).`;
    }
  }

  if (value.ngonNguKham.length > MAX_LANGUAGES) {
    errors.ngonNguKham = vi
      ? `Chọn tối đa ${MAX_LANGUAGES} ngôn ngữ.`
      : `Pick up to ${MAX_LANGUAGES} languages.`;
  }

  const year = value.namBatDauHanhNghe;
  if (year !== null && (!Number.isInteger(year) || year < MIN_PRACTICE_YEAR || year > thisYear)) {
    errors.namBatDauHanhNghe = vi
      ? `Nhập năm từ ${MIN_PRACTICE_YEAR} đến ${thisYear}.`
      : `Enter a year from ${MIN_PRACTICE_YEAR} to ${thisYear}.`;
  }

  if (value.ngayCapGiayPhep && value.ngayCapGiayPhep > todayIso()) {
    errors.ngayCapGiayPhep = vi
      ? "Ngày cấp không được sau hôm nay."
      : "The issue date cannot be in the future.";
  }

  return errors;
}

/** Moves focus to the first field, in form order, that has an error. */
export function focusFirstInvalid(form: HTMLFormElement, errors: ProfileFieldErrors) {
  const first = PROFILE_FIELDS.find((field) => errors[field.name]);
  if (!first) return;
  form
    .querySelector<HTMLElement>(
      `[data-field="${first.name}"] :is(input:not([type="hidden"]), textarea)`,
    )
    ?.focus();
}
