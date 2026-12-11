import type { CaBoQua, KetQuaCongTacLaiResponse } from "@/types/catalog.type";

/** How many skipped shifts the inline line lists before "… và M ca khác". */
const MAX_LISTED_SKIPS = 5;

const hhmm = (time: string | null) => (time ? time.slice(0, 5) : "--:--");

const ddmm = (date: string | null) => {
  if (!date) return "--/--";
  const [, month, day] = date.split("-");
  return `${day}/${month}`;
};

const skipLine = (shift: CaBoQua) =>
  [
    `${ddmm(shift.ngay)} ${hhmm(shift.gioBatDau)}–${hhmm(shift.gioKetThuc)}`,
    shift.tenPhong,
    shift.lyDo,
  ]
    .filter(Boolean)
    .join(" · ");

/**
 * The line shown after "Công tác lại": restored shifts, moved shifts and appointments, then the shifts that could not
 * be restored (up to 5, with their reason) so the admin can reschedule them by hand.
 */
export function reactivationSummary(result: KetQuaCongTacLaiResponse, vi: boolean) {
  const { soCaKhoiPhuc, soCaDoiPhong, soLichHenKhoiPhuc, cacCaBoQua } = result;
  const lines = [
    vi
      ? `Bác sĩ đã công tác lại. Khôi phục ${soCaKhoiPhuc} ca (${soCaDoiPhong} ca đổi phòng), ${soLichHenKhoiPhuc} lịch hẹn.`
      : `The doctor is active again. Restored ${soCaKhoiPhuc} shift(s) (${soCaDoiPhong} moved to another room), ${soLichHenKhoiPhuc} appointment(s).`,
  ];
  if (cacCaBoQua.length > 0) {
    lines.push(
      vi
        ? `Không khôi phục được ${cacCaBoQua.length} ca:`
        : `${cacCaBoQua.length} shift(s) could not be restored:`,
    );
    lines.push(...cacCaBoQua.slice(0, MAX_LISTED_SKIPS).map((shift) => `• ${skipLine(shift)}`));
    const more = cacCaBoQua.length - MAX_LISTED_SKIPS;
    if (more > 0) lines.push(vi ? `… và ${more} ca khác` : `… and ${more} more`);
  }
  return lines.join("\n");
}
