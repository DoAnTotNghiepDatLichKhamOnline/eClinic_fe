import { Info, X } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { YeuCauDoiLichResponse } from "@/types/booking.type";
import { PAST_APPROVAL } from "@/utils/shiftRequestPastApproval";
import { REQUEST_STATUS_PILL, REQUEST_TYPE_TAG } from "./shiftRequestLabels";

interface ShiftRequestDetailModalProps {
  request: YeuCauDoiLichResponse;
  onClose: () => void;
}

/** Read-only detail of one shift request (admin "Duyệt đổi ca / Nghỉ phép" tab). */
export function ShiftRequestDetailModal({
  request,
  onClose,
}: ShiftRequestDetailModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const type = REQUEST_TYPE_TAG[request.loaiYeuCau];
  const status = REQUEST_STATUS_PILL[request.trangThai];
  const receiver = request.bacSiNhan;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-100 max-h-[100dvh] overflow-y-auto overscroll-contain sm:max-h-[90vh]"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-4 bg-slate-50">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Info className="w-5 h-5 text-teal-600" />
            {vi ? "Chi tiết đơn yêu cầu" : "Request Details"} #{request.id}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 text-xs">
          <div>
            <span className="text-slate-500 font-medium">
              {vi ? "Bác sĩ gửi đơn:" : "Requesting Doctor:"}
            </span>
            <p className="font-bold text-sm text-slate-800 mt-0.5">
              {request.bacSi.hoTen}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/70">
            <div>
              <span className="text-slate-500 font-medium">
                {vi ? "Loại đơn:" : "Request Type:"}
              </span>
              <p className="font-bold text-slate-800 mt-0.5">
                {vi ? type.vi : type.en}
              </p>
            </div>
            <div>
              <span className="text-slate-500 font-medium">
                {vi ? "Trạng thái:" : "Status:"}
              </span>
              <p className="font-bold text-slate-800 mt-0.5">
                {vi ? status.vi : status.en}
                {request.quaHanDuyet && (
                  <span
                    className="text-orange-700"
                    title={vi ? PAST_APPROVAL.hintVi : PAST_APPROVAL.hintEn}
                  >
                    {" · "}
                    {vi ? PAST_APPROVAL.vi : PAST_APPROVAL.en}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div>
            <span className="text-slate-500 font-medium">
              {vi ? "Ca làm việc liên quan:" : "Target Shift:"}
            </span>
            <p className="font-semibold text-slate-800 mt-0.5">
              {request.ca.ngay} ({request.ca.gioBatDau.slice(0, 5)} -{" "}
              {request.ca.gioKetThuc.slice(0, 5)}) ·{" "}
              {request.ca.phongKham.tenPhong}
            </p>
          </div>

          {request.loaiYeuCau === "DOI_CA" && (
            <div className="p-3 bg-purple-50 rounded-xl border border-purple-200/70 text-purple-900">
              <span className="font-bold">
                {vi ? "Thông tin ca mong muốn đổi:" : "Desired Shift Details:"}
              </span>
              <p className="mt-1">
                {vi ? "Ngày" : "Date"}: {request.ngayMongMuon || "—"} ·{" "}
                {vi ? "Giờ" : "Time"}: {request.gioBatDauMongMuon?.slice(0, 5)} -{" "}
                {request.gioKetThucMongMuon?.slice(0, 5)} · {vi ? "Phòng" : "Room"}:{" "}
                {request.phongKhamMongMuon?.tenPhong ||
                  (vi ? "Giữ phòng hiện tại" : "Same room")}
              </p>
            </div>
          )}

          {request.loaiYeuCau === "NHUONG_CA" && (
            <div className="p-3 bg-sky-50 rounded-xl border border-sky-200/70 text-sky-900">
              <span className="font-bold">
                {vi ? "Bác sĩ nhận ca:" : "Receiving Doctor:"}
              </span>{" "}
              {receiver
                ? `${receiver.hocVi ? `${receiver.hocVi} ` : ""}${receiver.hoTen}`
                : "—"}
              {request.ghiChuBacSiNhan && (
                <p className="mt-1">
                  {vi ? "Ghi chú của bác sĩ nhận:" : "Receiver's note:"}{" "}
                  {request.ghiChuBacSiNhan}
                </p>
              )}
            </div>
          )}

          <div>
            <span className="text-slate-500 font-medium">
              {vi ? "Lý do của bác sĩ:" : "Doctor's Reason:"}
            </span>
            <p className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 text-slate-800 font-medium mt-1 leading-relaxed">
              {request.lyDo}
            </p>
          </div>

          {request.ghiChuXuLy && (
            <div>
              <span className="text-slate-500 font-medium">
                {vi ? "Ghi chú từ quản trị viên:" : "Admin Note:"}
              </span>
              <p className="p-3 bg-rose-50 rounded-xl border border-rose-200/70 text-rose-800 font-medium mt-1">
                {request.ghiChuXuLy}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0 px-4 sm:px-6 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg transition"
          >
            {vi ? "Đóng" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
