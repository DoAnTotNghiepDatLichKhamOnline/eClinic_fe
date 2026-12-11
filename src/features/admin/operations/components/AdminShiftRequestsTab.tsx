import { useState, useRef, useEffect, type FormEvent } from "react";
import {
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Filter,
  Check,
  X,
  FileText,
  RotateCcw,
  Eye,
  MoreVertical,
} from "lucide-react";
import { Dropdown } from "antd";
import { useLanguage } from "@/shared/context/LanguageContext";
import styles from "../../AdminDashboardPage.module.css";
import type { YeuCauDoiLichResponse } from "@/types/booking.type";
import type { BacSiLuaChonResponse } from "@/types/catalog.type";
import { PastApprovalTag } from "@/shared/components/booking/PastApprovalTag";
import { PAST_APPROVAL } from "@/utils/shiftRequestPastApproval";
import { ShiftRequestDetailModal } from "./ShiftRequestDetailModal";
import {
  REQUEST_STATUS_PILL,
  REQUEST_TYPE_TAG,
  type ShiftRequestStatusFilter,
  type ShiftRequestTypeFilter,
} from "./shiftRequestLabels";

interface AdminShiftRequestsTabProps {
  requests: YeuCauDoiLichResponse[];
  isLoading: boolean;
  /** Old rows shown while a new filter loads: dim them. */
  isUpdating?: boolean;
  doctors: BacSiLuaChonResponse[];
  onApprove: (id: number) => Promise<void>;
  onReject: (id: number, reason: string) => Promise<void>;
  highlightId?: number | null;
  statusFilter: ShiftRequestStatusFilter;
  onStatusFilterChange: (status: ShiftRequestStatusFilter) => void;
  doctorFilter: number | undefined;
  onDoctorFilterChange: (id: number | undefined) => void;
  typeFilter: ShiftRequestTypeFilter;
  onTypeFilterChange: (type: ShiftRequestTypeFilter) => void;
}

export function AdminShiftRequestsTab({
  requests,
  isLoading,
  isUpdating = false,
  doctors,
  onApprove,
  onReject,
  highlightId,
  statusFilter,
  onStatusFilterChange,
  doctorFilter,
  onDoctorFilterChange,
  typeFilter,
  onTypeFilterChange,
}: AdminShiftRequestsTabProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const pastApprovalHint = vi ? PAST_APPROVAL.hintVi : PAST_APPROVAL.hintEn;

  const [selectedRequestForDetail, setSelectedRequestForDetail] =
    useState<YeuCauDoiLichResponse | null>(null);
  const [rejectingRequestId, setRejectingRequestId] = useState<number | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const highlightRowRef = useRef<HTMLTableRowElement | null>(null);

  // Auto-scroll to highlighted request row if highlightId exists
  useEffect(() => {
    if (highlightId && highlightRowRef.current) {
      highlightRowRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [highlightId, requests]);

  // Client-side filter by doctor & type
  const filteredRequests = requests.filter((r) => {
    if (doctorFilter && r.bacSi.id !== doctorFilter) {
      return false;
    }
    if (typeFilter !== "ALL") {
      const rType = r.loaiYeuCau;
      if (rType !== typeFilter) return false;
    }
    return true;
  });

  const handleOpenRejectModal = (id: number) => {
    setRejectingRequestId(id);
    setRejectReason("");
  };

  const handleConfirmReject = async (e: FormEvent) => {
    e.preventDefault();
    if (!rejectingRequestId || !rejectReason.trim()) return;
    setIsSubmitting(true);
    try {
      await onReject(rejectingRequestId, rejectReason.trim());
      setRejectingRequestId(null);
      setRejectReason("");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetFilters = () => {
    onStatusFilterChange("ALL");
    onDoctorFilterChange(undefined);
    onTypeFilterChange("ALL");
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <span className="text-xs font-bold text-slate-500 mr-2 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              {vi ? "Trạng thái:" : "Status:"}
            </span>
            {(
              [
                { id: "ALL", vi: "Tất cả", en: "All" },
                { id: "CHO_DUYET", vi: "Chờ duyệt", en: "Pending" },
                { id: "QUA_HAN_DUYET", vi: PAST_APPROVAL.vi, en: PAST_APPROVAL.en },
                { id: "DA_DUYET", vi: "Đã duyệt", en: "Approved" },
                { id: "TU_CHOI", vi: "Từ chối", en: "Rejected" },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                title={s.id === "QUA_HAN_DUYET" ? pastApprovalHint : undefined}
                onClick={() => onStatusFilterChange(s.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${
                  statusFilter === s.id
                    ? "bg-teal-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {vi ? s.vi : s.en}
              </button>
            ))}
          </div>

          {/* Secondary Dropdown Filters */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Lọc theo Bác sĩ */}
            <select
              value={doctorFilter ?? ""}
              onChange={(e) =>
                onDoctorFilterChange(
                  e.target.value ? Number(e.target.value) : undefined,
                )
              }
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 outline-none focus:ring-2 focus:ring-teal-100 focus:border-teal-500"
            >
              <option value="">{vi ? "Tất cả bác sĩ" : "All Doctors"}</option>
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.hocVi ? `${doc.hocVi} ` : ""}
                  {doc.hoTen} ({doc.tenChuyenKhoa || "Bác sĩ"})
                </option>
              ))}
            </select>

            {/* Lọc theo Loại đơn */}
            <select
              value={typeFilter}
              onChange={(e) =>
                onTypeFilterChange(e.target.value as ShiftRequestTypeFilter)
              }
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 outline-none focus:ring-2 focus:ring-teal-100 focus:border-teal-500"
            >
              <option value="ALL">
                {vi ? "Tất cả loại đơn" : "All Request Types"}
              </option>
              <option value="XIN_NGHI">
                {vi ? "Chỉ Xin nghỉ" : "Leave only"}
              </option>
              <option value="DOI_CA">
                {vi ? "Chỉ Đổi ca" : "Shift change only"}
              </option>
              <option value="NHUONG_CA">
                {vi ? "Chỉ Nhường ca" : "Handover only"}
              </option>
            </select>

            <button
              type="button"
              onClick={handleResetFilters}
              title={vi ? "Đặt lại bộ lọc" : "Reset filters"}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Data Table (Bordered & Scrollable tương tự bảng Lịch trực) */}
      <div
        className={`${styles.tableScroll} transition-opacity ${isUpdating ? "opacity-60" : ""}`}
      >
        <table className={styles.adminTable}>
          <thead>
            <tr>
              <th className="w-12 text-center">ID</th>
              <th className="min-w-[180px]">
                {vi ? "Bác sĩ yêu cầu" : "Doctor"}
              </th>
              <th className="w-28">{vi ? "Loại đơn" : "Type"}</th>
              <th className="min-w-[180px]">
                {vi ? "Ca làm việc liên quan" : "Shift"}
              </th>
              <th className="min-w-[160px]">
                {vi ? "Ca mong muốn / Thay thế" : "Target Shift"}
              </th>
              <th className="max-w-[200px]">
                {vi ? "Lý do" : "Reason"}
              </th>
              <th className="w-44">
                {vi ? "Bệnh nhân ảnh hưởng" : "Affected Patients"}
              </th>
              <th className="w-36 text-center">
                {vi ? "Hành động" : "Action"}
              </th>
            </tr>
          </thead>
          <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-teal-500 border-t-transparent mb-2" />
                    <p>
                      {vi
                        ? "Đang tải danh sách yêu cầu..."
                        : "Loading requests..."}
                    </p>
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <FileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">
                      {vi
                        ? "Không có yêu cầu đổi ca / xin nghỉ nào phù hợp với bộ lọc."
                        : "No requests found matching the current filter."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredRequests.map((r) => {
                  const isHighlighted = highlightId === r.id;
                  const typeTag = REQUEST_TYPE_TAG[r.loaiYeuCau];
                  const statusPill = REQUEST_STATUS_PILL[r.trangThai];
                  const receiver = r.bacSiNhan;
                  const affectedPatients = r.ca.soLuotDaDat;
                  const docInfo = r.bacSi;
                  const docName = docInfo.hoTen;
                  const specialty = r.ca.tenChuyenKhoa;

                  return (
                    <tr
                      key={r.id}
                      ref={isHighlighted ? highlightRowRef : undefined}
                      className={`transition ${
                        isHighlighted
                          ? "bg-teal-50/90 font-medium ring-2 ring-teal-500 ring-inset"
                          : "hover:bg-slate-50/80"
                      }`}
                    >
                      <td className="py-3 px-3.5 text-center font-bold text-slate-500">
                        #{r.id}
                      </td>

                      {/* Bác sĩ yêu cầu */}
                      <td className="py-3 px-3.5">
                        <div className="flex items-center gap-2.5">
                          {docInfo?.anhDaiDien ? (
                            <img
                              src={docInfo.anhDaiDien}
                              alt={docName}
                              className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs shrink-0">
                              {docName.split(" ").slice(-1)[0]?.charAt(0) ||
                                "BS"}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 truncate">
                              {docInfo?.hocVi ? `${docInfo.hocVi} ` : ""}
                              {docName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {specialty}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Loại yêu cầu */}
                      <td className="py-3 px-3.5">
                        <span
                          className={`inline-block px-2.5 py-1 text-[11px] font-bold rounded-md border ${typeTag.className}`}
                        >
                          {vi ? typeTag.vi : typeTag.en}
                        </span>
                      </td>

                      {/* Ca làm việc liên quan */}
                      <td className="py-3 px-3.5 text-slate-700">
                        <div className="flex items-center gap-1 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {r.ca.ngay}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {r.ca.gioBatDau.slice(0, 5)}
                          {" - "}
                          {r.ca.gioKetThuc.slice(0, 5)}
                          {" · "}
                          {r.ca.phongKham.tenPhong}
                        </div>
                        {r.quaHanDuyet && <PastApprovalTag className="mt-1" />}
                      </td>

                      {/* Ca mong muốn (Đổi ca) / Bác sĩ nhận (Nhường ca) */}
                      <td className="py-3 px-3.5 text-slate-700">
                        {r.loaiYeuCau === "NHUONG_CA" ? (
                          <div className="font-semibold text-sky-900">
                            {"→ "}
                            {receiver
                              ? `${receiver.hocVi ? `${receiver.hocVi} ` : ""}${receiver.hoTen}`
                              : "—"}
                          </div>
                        ) : r.loaiYeuCau === "DOI_CA" && r.ngayMongMuon ? (
                          <div>
                            <div className="font-semibold text-purple-900">
                              {r.ngayMongMuon}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {r.gioBatDauMongMuon?.slice(0, 5)} -{" "}
                              {r.gioKetThucMongMuon?.slice(0, 5)}
                              {r.phongKhamMongMuon?.tenPhong
                                ? ` · ${r.phongKhamMongMuon.tenPhong}`
                                : ""}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">
                            {vi ? "— (Nghỉ phép)" : "— (Leave)"}
                          </span>
                        )}
                      </td>

                      {/* Lý do */}
                      <td className="py-3 px-3.5">
                        <div
                          className="max-w-[180px] truncate text-slate-700 font-medium"
                          title={r.lyDo}
                        >
                          {r.lyDo}
                        </div>
                      </td>

                      {/* Bệnh nhân bị ảnh hưởng */}
                      <td className="py-3 px-3.5">
                        {affectedPatients > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            {vi
                              ? `${affectedPatients} bệnh nhân cần đổi`
                              : `${affectedPatients} pts need move`}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            {vi ? "0 bệnh nhân (an toàn)" : "0 patients (safe)"}
                          </span>
                        )}
                      </td>

                      {/* Hành động (Giữ nút Chi tiết ngoài, gom Phê duyệt / Từ chối vào menu 3 chấm) */}
                      <td className="text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedRequestForDetail(r)}
                            className={styles.actionBtnOutline}
                            title={vi ? "Xem chi tiết yêu cầu" : "View detail"}
                          >
                            <Eye size={13} />
                            {vi ? "Chi tiết" : "Detail"}
                          </button>
                          {r.trangThai === "CHO_DUYET" ? (
                            <Dropdown
                              menu={{
                                items: [
                                  {
                                    key: "approve",
                                    label: vi ? "Phê duyệt" : "Approve",
                                    icon: <Check size={14} className="text-emerald-600" />,
                                    // Quá hạn duyệt: backend từ chối (409), chỉ còn Từ chối
                                    disabled: r.quaHanDuyet,
                                    extra: r.quaHanDuyet
                                      ? vi
                                        ? "Quá hạn"
                                        : "Past due"
                                      : undefined,
                                    title: r.quaHanDuyet ? pastApprovalHint : undefined,
                                    onClick: () => void onApprove(r.id),
                                  },
                                  {
                                    type: "divider",
                                  },
                                  {
                                    key: "reject",
                                    label: vi ? "Từ chối" : "Reject",
                                    icon: <X size={14} />,
                                    danger: true,
                                    onClick: () => handleOpenRejectModal(r.id),
                                  },
                                ],
                              }}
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
                          ) : (
                            <span
                              className={`inline-block px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${statusPill.className}`}
                              title={r.ghiChuXuLy || undefined}
                            >
                              {vi ? statusPill.vi : statusPill.en}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
      </div>

      {/* 3. Modal Xem Chi Tiết Yêu Cầu */}
      {selectedRequestForDetail && (
        <ShiftRequestDetailModal
          request={selectedRequestForDetail}
          onClose={() => setSelectedRequestForDetail(null)}
        />
      )}

      {/* 4. Modal Từ Chối Yêu Cầu */}
      {rejectingRequestId !== null && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-100 max-h-[100dvh] overflow-y-auto overscroll-contain sm:max-h-[90vh]"
          >
            <form onSubmit={handleConfirmReject}>
              <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-4 bg-rose-50/50">
                <h3 className="text-sm font-bold text-rose-900 flex items-center gap-2">
                  <XCircle className="w-5 h-5 text-rose-600" />
                  {vi
                    ? "Từ chối yêu cầu đổi ca / xin nghỉ"
                    : "Reject Shift Request"}
                </h3>
                <button
                  type="button"
                  onClick={() => setRejectingRequestId(null)}
                  className="text-slate-400 hover:text-slate-700 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-6 text-xs space-y-3">
                <p className="text-slate-600">
                  {vi
                    ? `Bạn đang chuẩn bị từ chối đơn yêu cầu #${rejectingRequestId}. Vui lòng nhập lý do cụ thể để gửi thông báo lại cho bác sĩ:`
                    : `You are about to reject request #${rejectingRequestId}. Please enter a reason to notify the doctor:`}
                </p>
                <textarea
                  required
                  rows={3}
                  maxLength={500}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder={
                    vi
                      ? "VD: Ca trực đã có 5 bệnh nhân đã thanh toán, không tìm được bác sĩ thay thế..."
                      : "e.g. Existing bookings cannot be rescheduled..."
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-500"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:gap-2.5 sm:*:min-h-0 px-4 sm:px-6 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-slate-50 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRejectingRequestId(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg transition"
                >
                  {vi ? "Hủy" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !rejectReason.trim()}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition shadow-xs"
                >
                  {isSubmitting
                    ? vi
                      ? "Đang xử lý..."
                      : "Processing..."
                    : vi
                      ? "Xác nhận từ chối"
                      : "Confirm Reject"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
