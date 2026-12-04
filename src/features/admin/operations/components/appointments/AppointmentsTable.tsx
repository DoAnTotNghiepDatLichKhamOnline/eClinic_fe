import { Dropdown, type MenuProps } from "antd";
import {
  CalendarClock,
  FileText,
  Link2,
  MoreVertical,
  Printer,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { formatFullDate } from "@/utils/dateFormatting";
import type { LichHenQuanTriResponse } from "@/types/booking.type";
import {
  CHANNEL_LABELS,
  SEX_LABELS,
  canAdminChange,
  timeOf,
} from "../../appointmentLabels";
import { AppointmentStatusPill } from "./AppointmentStatusPill";
import styles from "../../../AdminDashboardPage.module.css";

interface AppointmentsTableProps {
  rows: LichHenQuanTriResponse[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onOpenDetail: (row: LichHenQuanTriResponse) => void;
  onCancel: (row: LichHenQuanTriResponse) => void;
  onReschedule: (row: LichHenQuanTriResponse) => void;
  onReissue: (row: LichHenQuanTriResponse) => void;
  /** Pending rows only: opens the verify-then-print dialog. */
  onPrintSlip: (row: LichHenQuanTriResponse) => void;
  /** Phase 3 passes it; without it the menu item shows disabled. */
  onViewExamDetail?: (row: LichHenQuanTriResponse) => void;
}

const COLUMN_COUNT = 7;

export function AppointmentsTable({
  rows,
  isLoading,
  isError,
  onRetry,
  hasActiveFilters,
  onResetFilters,
  onOpenDetail,
  onCancel,
  onReschedule,
  onReissue,
  onPrintSlip,
  onViewExamDetail,
}: AppointmentsTableProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";

  const menuItems = (row: LichHenQuanTriResponse): MenuProps["items"] => {
    const items: NonNullable<MenuProps["items"]> = [];
    if (row.trangThai === "DA_XAC_NHAN") {
      items.push({
        key: "print",
        label: vi ? "In phiếu khám" : "Print slip",
        icon: <Printer size={14} />,
        onClick: () => onPrintSlip(row),
      });
    }
    if (row.trangThai === "DA_HOAN_THANH") {
      const comingSoon = vi ? " (sắp có)" : " (coming soon)";
      items.push({
        key: "exam",
        label: `${vi ? "Xem chi tiết khám" : "View exam detail"}${onViewExamDetail ? "" : comingSoon}`,
        icon: <FileText size={14} />,
        disabled: !onViewExamDetail,
        onClick: () => onViewExamDetail?.(row),
      });
    }
    if (row.trangThai === "DA_XAC_NHAN" || row.trangThai === "DA_HOAN_THANH") {
      items.push({
        key: "reissue",
        label: vi ? "Cấp lại liên kết" : "Reissue link",
        icon: <Link2 size={14} />,
        onClick: () => onReissue(row),
      });
    }
    if (canAdminChange(row)) {
      items.push(
        {
          key: "reschedule",
          label: vi ? "Đổi lịch" : "Reschedule",
          icon: <CalendarClock size={14} />,
          onClick: () => onReschedule(row),
        },
        { type: "divider" },
        {
          key: "cancel",
          label: vi ? "Hủy lịch hẹn" : "Cancel appointment",
          icon: <XCircle size={14} />,
          danger: true,
          onClick: () => onCancel(row),
        },
      );
    }
    return items;
  };

  const renderBody = () => {
    if (isLoading) {
      return Array.from({ length: 5 }, (_, index) => (
        <tr key={`skeleton-${index}`} aria-hidden="true">
          {Array.from({ length: COLUMN_COUNT }, (__, cell) => (
            <td key={cell}>
              <div className="h-3.5 w-full max-w-[140px] animate-pulse rounded bg-slate-200" />
              {cell < 3 && (
                <div className="mt-2 h-3 w-2/3 max-w-[90px] animate-pulse rounded bg-slate-100" />
              )}
            </td>
          ))}
        </tr>
      ));
    }

    if (isError) {
      return (
        <tr>
          <td colSpan={COLUMN_COUNT}>
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <span>
                {vi
                  ? "Không tải được danh sách lịch hẹn."
                  : "Could not load appointments."}
              </span>
              <button type="button" className={styles.actionBtnDanger} onClick={onRetry}>
                <RotateCcw size={13} aria-hidden="true" />
                {vi ? "Thử lại" : "Retry"}
              </button>
            </div>
          </td>
        </tr>
      );
    }

    if (rows.length === 0) {
      return (
        <tr>
          <td colSpan={COLUMN_COUNT} className="py-8 text-center text-sm text-slate-500">
            <p>
              {vi
                ? "Không có lịch hẹn nào khớp bộ lọc."
                : "No appointments match these filters."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
              >
                <RotateCcw size={13} aria-hidden="true" />
                {vi ? "Đặt lại bộ lọc" : "Reset filters"}
              </button>
            )}
          </td>
        </tr>
      );
    }

    return rows.map((row) => {
      const items = menuItems(row);
      const phone =
        row.benhNhan.soDienThoai ?? row.nguoiGiamHo?.soDienThoai ?? "—";
      const sex = SEX_LABELS[row.benhNhan.gioiTinh];
      const ageSex = [
        row.benhNhan.tuoi != null
          ? `${row.benhNhan.tuoi} ${vi ? "tuổi" : "y/o"}`
          : null,
        sex ? (vi ? sex.vi : sex.en) : null,
      ]
        .filter(Boolean)
        .join(" · ");
      const channel = CHANNEL_LABELS[row.kenhDat];

      return (
        <tr
          key={row.id}
          onClick={() => onOpenDetail(row)}
          className="cursor-pointer hover:bg-slate-50"
        >
          <td className="whitespace-nowrap">
            <span className="block font-medium text-slate-800">
              {formatFullDate(row.gioKhamDuKien, lang)}
            </span>
            <span className="block text-xs text-slate-600 tabular-nums">
              {timeOf(row.gioBatDauKhung)}–{timeOf(row.gioKetThucKhung)}
            </span>
            <span className="block text-[11px] text-slate-500">
              {vi ? "STT" : "No."} {row.soThuTu}
            </span>
          </td>
          <td>
            <span className="block font-semibold text-slate-800">
              {row.benhNhan.hoTen}
            </span>
            {ageSex && (
              <span className="block text-xs text-slate-600">{ageSex}</span>
            )}
            <span className="block text-xs text-slate-600 tabular-nums">{phone}</span>
            {row.nguoiGiamHo && (
              <span className="block text-xs text-slate-500">
                {vi ? "Người giám hộ" : "Guardian"}: {row.nguoiGiamHo.hoTen}
              </span>
            )}
            <span className="block font-mono text-[11px] text-slate-500">
              {row.maTraCuu}
            </span>
            {row.doiChieu.canDoiChieu && (
              <span className="mt-1 inline-block rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                {vi ? "Cần đối chiếu" : "Needs verification"}
              </span>
            )}
          </td>
          <td>
            <span className="block text-slate-800">{row.bacSi?.hoTen ?? "—"}</span>
            {row.chuyenKhoa?.ten && (
              <span className="block text-xs text-slate-500">{row.chuyenKhoa.ten}</span>
            )}
          </td>
          <td>
            <span className="block text-slate-800">{row.phongKham.tenPhong}</span>
            {row.phongKham.tang && (
              <span className="block text-xs text-slate-500">{row.phongKham.tang}</span>
            )}
          </td>
          <td className="text-xs text-slate-700">
            {channel ? (vi ? channel.vi : channel.en) : "—"}
          </td>
          <td>
            <div className="flex flex-col items-start gap-1">
              <AppointmentStatusPill status={row.trangThai} />
              {row.canDoiLich && (
                <span className="inline-block whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                  {vi ? "Cần đổi lịch" : "Needs rescheduling"}
                </span>
              )}
            </div>
          </td>
          <td>
            <div
              className="flex items-center justify-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => onOpenDetail(row)}
              >
                {vi ? "Chi tiết" : "Details"}
              </button>
              {items && items.length > 0 && (
                <Dropdown
                  menu={{ items }}
                  trigger={["click"]}
                  placement="bottomRight"
                >
                  <button
                    type="button"
                    className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 hover:border-slate-300 transition-colors cursor-pointer"
                    title={vi ? "Thao tác khác" : "More actions"}
                    aria-label={vi ? "Thao tác khác" : "More actions"}
                  >
                    <MoreVertical size={14} />
                  </button>
                </Dropdown>
              )}
            </div>
          </td>
        </tr>
      );
    });
  };

  return (
    <div className={styles.tableScroll}>
      <table className={styles.adminTable} aria-busy={isLoading}>
        <thead>
          <tr>
            <th>{vi ? "Giờ khám" : "Time"}</th>
            <th>{vi ? "Bệnh nhân" : "Patient"}</th>
            <th>{vi ? "Bác sĩ" : "Doctor"}</th>
            <th>{vi ? "Phòng" : "Room"}</th>
            <th>{vi ? "Kênh" : "Channel"}</th>
            <th>{vi ? "Trạng thái" : "Status"}</th>
            <th>{vi ? "Thao tác" : "Actions"}</th>
          </tr>
        </thead>
        <tbody>{renderBody()}</tbody>
      </table>
    </div>
  );
}
