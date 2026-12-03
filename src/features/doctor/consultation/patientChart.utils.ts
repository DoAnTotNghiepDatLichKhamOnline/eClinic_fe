import { normalizeName } from "@/features/patient/appointment/appointment.utils";
import type {
  LanKhamTruocItem,
  LatestVitals,
  RecurringDiagnosis,
} from "@/types/consultation.type";

/** Lần khám mới nhất trước. Backend đã sắp sẵn nhưng không dựa vào đó. */
const sortNewestFirst = (visits: LanKhamTruocItem[]) =>
  [...visits].sort((a, b) => b.gioKhamDuKien.localeCompare(a.gioKhamDuKien));

/**
 * Chẩn đoán xuất hiện từ 2 lần khám trước trở lên, hoặc có mã ICD mạn tính.
 * Gom theo mã ICD chính; không có mã thì theo nội dung chẩn đoán (bỏ dấu, hoa/thường).
 * Thứ tự: mạn tính trước, rồi số lần giảm dần, rồi lần gần nhất mới hơn trước.
 */
export function getRecurringDiagnoses(
  visits: LanKhamTruocItem[],
): RecurringDiagnosis[] {
  const groups = new Map<string, RecurringDiagnosis>();

  for (const visit of sortNewestFirst(visits)) {
    const ketQua = visit.ketQua;
    const chanDoan = ketQua?.chanDoan?.trim();
    if (!ketQua || !chanDoan) continue;

    const icd = ketQua.icdChinh;
    const key = icd ? `icd:${icd.ma}` : `text:${normalizeName(chanDoan)}`;
    const existing = groups.get(key);

    if (existing) {
      existing.count += 1;
      existing.chronic = existing.chronic || Boolean(icd?.manTinh);
    } else {
      groups.set(key, {
        key,
        label: icd?.ten || chanDoan,
        icdCode: icd?.ma ?? null,
        count: 1,
        lastSeenAt: visit.gioKhamDuKien,
        chronic: Boolean(icd?.manTinh),
      });
    }
  }

  return [...groups.values()]
    .filter((item) => item.chronic || item.count >= 2)
    .sort(
      (a, b) =>
        Number(b.chronic) - Number(a.chronic) ||
        b.count - a.count ||
        b.lastSeenAt.localeCompare(a.lastSeenAt),
    );
}

/** Sinh hiệu của lần khám trước gần nhất có ít nhất một chỉ số; null khi chưa có. */
export function getLatestVitals(
  visits: LanKhamTruocItem[],
): LatestVitals | null {
  const visit = sortNewestFirst(visits).find((item) => {
    const sinhHieu = item.ketQua?.sinhHieu;
    return (
      sinhHieu != null &&
      Object.values(sinhHieu).some((value) => value !== null && value !== undefined)
    );
  });

  const sinhHieu = visit?.ketQua?.sinhHieu;
  if (!visit || !sinhHieu) return null;

  return {
    sinhHieu,
    measuredAt: visit.gioKhamDuKien,
    doctorName: visit.bacSi.hoTen,
  };
}

/** Các lần khám trước cho dòng thời gian, mới nhất trước. Bỏ bản cũ do đổi lịch để lại, như backend vẫn bỏ khi đếm. */
export function getTimelineVisits(visits: LanKhamTruocItem[]): LanKhamTruocItem[] {
  return sortNewestFirst(visits).filter((visit) => visit.trangThai !== "DA_HUY_DO_DOI_LICH");
}
