import { Modal } from "antd";
import dayjs from "dayjs";
import { CalendarPlus, Loader2 } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import {
  buildVisitBookingPath,
  formatIsoToDob,
  formatSlotRange,
} from "@/features/patient/appointment/appointment.utils";
import { useLanguage } from "@/shared/context/LanguageContext";
import { useChiTietLichHen } from "@/hooks/useBooking";
import { ExamResultRecord } from "@/shared/components/medical/ExamResultRecord";
import { formatFullDateWithWeekday } from "@/utils/dateFormatting";
import { AppointmentReviewSection } from "./AppointmentReviewSection";

type VisitResultModalProps = {
  maPhieuKham: string;
  onClose: () => void;
};

/**
 * "Kết quả & đánh giá" of a completed visit on My appointments, deep-linked by ?ticket=<maPhieuKham>
 * (the slip's "Đánh giá lượt khám" link lands here). Everything else about the appointment lives on
 * the slip /phieu-kham/<maPhieuKham>, so a visit that is not completed goes straight there.
 */
export function VisitResultModal({ maPhieuKham, onClose }: VisitResultModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { chiTiet, isLoading, isError, refetch } = useChiTietLichHen(maPhieuKham);
  // Ngày hẹn tái khám đã qua thì không ghi lên nút; trang đặt lịch tự báo ngày đó không đặt được
  const recommendedDate = chiTiet?.ketQua?.ngayTaiKhamDeXuat ?? "";
  const followUpDate =
    recommendedDate && recommendedDate >= dayjs().format("YYYY-MM-DD") ? recommendedDate : "";

  if (chiTiet && chiTiet.lichHen.trangThai !== "DA_HOAN_THANH") {
    return <Navigate to={`/phieu-kham/${encodeURIComponent(maPhieuKham)}`} replace />;
  }

  return (
    <Modal
      open
      onCancel={onClose}
      footer={null}
      width={680}
      centered
      destroyOnHidden
      title={vi ? "Kết quả khám & đánh giá" : "Visit results & review"}
    >
      <div aria-live="polite" aria-busy={isLoading} className="space-y-5">
        {isLoading ? (
          <div
            role="status"
            className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500"
          >
            <Loader2 size={32} className="animate-spin text-emerald-700" aria-hidden="true" />
            <p className="text-sm">{vi ? "Đang tải kết quả khám..." : "Loading visit results..."}</p>
          </div>
        ) : isError ? (
          <div role="alert" className="py-8 text-center">
            <p className="text-sm text-rose-700">
              {vi ? "Không thể tải kết quả khám." : "Could not load the visit results."}
            </p>
            <button
              type="button"
              className="mt-3 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              onClick={() => void refetch()}
            >
              {vi ? "Thử lại" : "Try again"}
            </button>
          </div>
        ) : chiTiet ? (
          <>
            <p className="text-sm text-slate-600">
              <strong className="text-slate-800">{chiTiet.lichHen.bacSi.hoTen}</strong>
              {" · "}
              {chiTiet.lichHen.tenChuyenKhoa}
              {" · "}
              {formatFullDateWithWeekday(chiTiet.lichHen.ngay, lang)}
              {" · "}
              {chiTiet.lichHen.hoTenBenhNhan}
            </p>
            {chiTiet.ketQua ? (
              <ExamResultRecord ketQua={chiTiet.ketQua} maLuotKham={chiTiet.lichHen.maLuotKham} />
            ) : (
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-600">
                {vi
                  ? "Chưa có kết quả khám cho lượt khám này."
                  : "There is no exam result for this visit yet."}
              </p>
            )}
            <Link
              to={buildVisitBookingPath({
                kind: "followup",
                maPhieuKham: chiTiet.lichHen.maPhieuKham,
                idBacSi: chiTiet.lichHen.bacSi?.id,
                ngay: followUpDate || undefined,
                gio: formatSlotRange(chiTiet.lichHen.gioBatDauKhung),
              })}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <CalendarPlus size={16} aria-hidden="true" />
              {followUpDate
                ? vi
                  ? `Đặt lịch tái khám ngày ${formatIsoToDob(followUpDate)}`
                  : `Book follow-up on ${formatIsoToDob(followUpDate)}`
                : vi
                  ? "Đặt lịch tái khám"
                  : "Book follow-up"}
            </Link>
            <AppointmentReviewSection
              maPhieuKham={chiTiet.lichHen.maPhieuKham}
              trangThai={chiTiet.lichHen.trangThai}
              duocDanhGia={chiTiet.duocDanhGia}
              danhGia={chiTiet.danhGia}
              tenBacSi={chiTiet.lichHen.bacSi?.hoTen}
            />
          </>
        ) : (
          <p role="status" className="py-8 text-center text-sm text-slate-500">
            {vi ? "Không tìm thấy lượt khám này." : "This visit was not found."}
          </p>
        )}
      </div>
    </Modal>
  );
}
