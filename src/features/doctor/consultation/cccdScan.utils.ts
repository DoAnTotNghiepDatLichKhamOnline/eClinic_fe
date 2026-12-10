import type { GioiTinh } from "@/types/common.type";
import type { CccdQrData } from "@/utils/cccdQr";

/** Đích của lần quét: điền cho người giám hộ hay cho chính bệnh nhân, cùng hồ sơ đã lưu của lượt khám. */
export type CccdScanTarget = {
  guardianMode: boolean;
  profile: { ngaySinh?: string | null; gioiTinh?: GioiTinh; tuoi?: number | null };
  guardianName?: string | null;
};

export type CccdScanWarning =
  | { code: "adult-card-for-child"; cardAge: number; childAge: number }
  | { code: "dob-far"; cardDob: string; profileDob: string }
  | { code: "gender-differs"; card: GioiTinh; profile: GioiTinh }
  | { code: "child-own-card" }
  | { code: "guardian-under-18"; cardAge: number };

const YMD = /^(\d{4})-(\d{2})-(\d{2})/;

/** Ngày dạng yyyy-MM-dd (có thể kèm giờ phía sau) → yyyy-MM-dd; không hợp lệ thì null. */
const dateKey = (value: string | null | undefined) => {
  const match = value ? YMD.exec(value) : null;
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
};

/** Số năm tròn từ `from` đến `to` (cùng cách tính với `ageAt`); ngày không hợp lệ thì null. */
function wholeYears(from: string, to: string): number | null {
  const a = YMD.exec(from);
  const b = YMD.exec(to);
  if (!a || !b) return null;
  const months =
    (Number(b[1]) - Number(a[1])) * 12 +
    (Number(b[2]) - Number(a[2])) -
    (Number(b[3]) < Number(a[3]) ? 1 : 0);
  return Math.floor(months / 12);
}

/**
 * Cảnh báo khi thẻ vừa quét có vẻ không phải của người cần điền, so với hồ sơ đã lưu của lượt khám.
 * Chế độ bệnh nhân: thẻ người lớn cho trẻ dưới 14, ngày sinh lệch từ 2 năm, giới tính khác.
 * Chế độ giám hộ: thẻ trùng ngày sinh của trẻ, hoặc chủ thẻ chưa đủ 18 tuổi. Cảnh báo không chặn "Áp dụng".
 */
export function cccdScanWarnings({
  scanned,
  target,
  today,
}: {
  scanned: Pick<CccdQrData, "ngaySinh" | "gioiTinh">;
  target: CccdScanTarget;
  today: string;
}): CccdScanWarning[] {
  const { profile } = target;
  const cardAge = wholeYears(scanned.ngaySinh, today);
  const profileDob = dateKey(profile.ngaySinh);

  if (target.guardianMode) {
    if (profileDob && dateKey(scanned.ngaySinh) === profileDob) return [{ code: "child-own-card" }];
    if (cardAge != null && cardAge < 18) return [{ code: "guardian-under-18", cardAge }];
    return [];
  }

  const warnings: CccdScanWarning[] = [];
  const childAge = profile.tuoi;
  const adultCardForChild = childAge != null && childAge < 14 && cardAge != null && cardAge >= 18;
  if (adultCardForChild) warnings.push({ code: "adult-card-for-child", cardAge, childAge });

  if (!adultCardForChild && profileDob) {
    const [earlier, later] =
      scanned.ngaySinh < profileDob ? [scanned.ngaySinh, profileDob] : [profileDob, scanned.ngaySinh];
    const gap = wholeYears(earlier, later);
    if (gap != null && gap >= 2) {
      warnings.push({ code: "dob-far", cardDob: scanned.ngaySinh, profileDob });
    }
  }

  if ((profile.gioiTinh === "NAM" || profile.gioiTinh === "NU") && profile.gioiTinh !== scanned.gioiTinh) {
    warnings.push({ code: "gender-differs", card: scanned.gioiTinh, profile: profile.gioiTinh });
  }

  return warnings;
}
