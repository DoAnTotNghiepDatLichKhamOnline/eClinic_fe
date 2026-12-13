import type { GioiTinh } from "@/types/common.type";

/** Thông tin đọc được từ mã QR trên thẻ CCCD. `ngaySinh` dạng yyyy-MM-dd. */
export type CccdQrData = {
  cccd: string;
  cmndCu: string | null;
  hoTen: string;
  ngaySinh: string;
  gioiTinh: GioiTinh;
  diaChi: string;
};

export type CccdQrParseResult =
  | { ok: true; data: CccdQrData }
  | { ok: false; reason: "not-cccd" | "unreadable" };

const NOT_CCCD: CccdQrParseResult = { ok: false, reason: "not-cccd" };
const UNREADABLE: CccdQrParseResult = { ok: false, reason: "unreadable" };

const collapseSpaces = (value: string) => value.replace(/\s+/g, " ").trim();

/** ddMMyyyy → yyyy-MM-dd nếu là ngày có thật, từ năm 1900 và không ở tương lai; không thì null. */
function parseDob(value: string): string | null {
  const day = Number(value.slice(0, 2));
  const month = Number(value.slice(2, 4));
  const year = Number(value.slice(4, 8));
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    year < 1900 ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  const now = new Date();
  if (date.getTime() > Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) return null;
  return `${value.slice(4, 8)}-${value.slice(2, 4)}-${value.slice(0, 2)}`;
}

/**
 * Đọc nội dung mã QR trên thẻ CCCD gắn chip, các trường ngăn bởi `|`:
 * `<CCCD 12 số>|<CMND cũ 9 số hoặc rỗng>|<Họ và tên>|<Ngày sinh ddMMyyyy>|<Nam/Nữ>|<Nơi thường trú>|<Ngày cấp ddMMyyyy>`.
 * Mỗi trường được nhận theo hình dạng (mốc là ô giới tính đứng sau một ngày 8 chữ số), các trường thừa phía sau bị bỏ qua.
 * Không đoán: thiếu hoặc sai một trường thì trả `unreadable`; không phải mã CCCD thì trả `not-cccd`.
 */
export function parseCccdQr(text: string): CccdQrParseResult {
  const fields = text
    .replace(/^﻿/, "")
    .normalize("NFC")
    .trim()
    .split("|")
    .map((field) => field.trim());

  if (fields.length < 6 || !/^\d{12}$/.test(fields[0])) return NOT_CCCD;

  let g = -1;
  for (let i = 3; i < fields.length; i++) {
    if (/^(nam|nữ)$/i.test(fields[i]) && /^\d{8}$/.test(fields[i - 1])) {
      g = i;
      break;
    }
  }
  if (g < 0 || g + 1 >= fields.length) return UNREADABLE;

  const ngaySinh = parseDob(fields[g - 1]);
  if (!ngaySinh) return UNREADABLE;

  const hoTen = collapseSpaces(fields[g - 2]);
  if (!hoTen || hoTen.length > 150 || !/^[\p{L}\s'.-]+$/u.test(hoTen)) return UNREADABLE;

  const diaChi = collapseSpaces(fields[g + 1]);
  if (!diaChi || diaChi.length > 500) return UNREADABLE;

  const cmndCu = g === 4 && /^\d{9}$|^\d{12}$/.test(fields[1]) ? fields[1] : null;
  const gioiTinh: GioiTinh = fields[g].toLowerCase() === "nam" ? "NAM" : "NU";

  return { ok: true, data: { cccd: fields[0], cmndCu, hoTen, ngaySinh, gioiTinh, diaChi } };
}
