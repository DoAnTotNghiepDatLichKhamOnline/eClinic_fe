import { useState, useEffect, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  CalendarPlus,
  RotateCcw,
  AlertTriangle,
  CalendarDays,
  CalendarClock,
  Users,
  Edit3,
  Trash2,
  MoreVertical,
} from "lucide-react";
import { Dropdown } from "antd";
import { adminBookingService as bookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { CaLamViecResponse } from "@/types/booking.type";
import { CreateShiftModal } from "./CreateShiftModal";
import { AdminShiftRequestsTab } from "./AdminShiftRequestsTab";
import type {
  ShiftRequestStatusFilter,
  ShiftRequestTypeFilter,
} from "./shiftRequestLabels";
import { ShiftPatientsModal } from "./ShiftPatientsModal";
import { notifyAuth } from "@/utils/authNotification";
import { Pagination } from "@/shared/components/ui/Pagination";
import {
  useAdminClinicOptions,
  useAdminDoctorOptions,
} from "../hooks/useAdminCatalogOptions";
import {
  SHIFT_PAGE_SIZE,
  adminPendingShiftRequestsCountQueryOptions,
  adminRescheduleNeededQueryOptions,
  adminShiftPageQueryOptions,
  defaultShiftRange,
} from "../../adminSectionQueries";
import styles from "../../AdminDashboardPage.module.css";

function formatDateDisplay(dateStr?: string | null): string {
  if (!dateStr) return "—";
  if (dateStr.includes("-")) {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
  }
  return dateStr;
}

export function AdminScheduleSection() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const client = useQueryClient();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isCreateShiftOpen, setIsCreateShiftOpen] = useState(false);

  const { from: defaultFrom, through: defaultThrough } = defaultShiftRange();

  const [filterFromDate, setFilterFromDate] = useState(defaultFrom);
  const [filterThroughDate, setFilterThroughDate] = useState(defaultThrough);
  const [filterDoctorId, setFilterDoctorId] = useState<number | undefined>(
    undefined,
  );
  const [filterClinicId, setFilterClinicId] = useState<number | undefined>(
    undefined,
  );

  const [selectedShiftForPatients, setSelectedShiftForPatients] =
    useState<CaLamViecResponse | null>(null);
  const [editingShift, setEditingShift] = useState<CaLamViecResponse | null>(
    null,
  );
  const [cancellingShift, setCancellingShift] =
    useState<CaLamViecResponse | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [shiftPage, setShiftPage] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");
  const urlIdYeuCau = searchParams.get("idYeuCau")
    ? Number(searchParams.get("idYeuCau"))
    : null;

  const [activeTab, setActiveTab] = useState<"shifts" | "requests">(
    urlTab === "requests" ? "requests" : "shifts",
  );

  // Tab 2 filter states
  const [requestStatusFilter, setRequestStatusFilter] =
    useState<ShiftRequestStatusFilter>(urlIdYeuCau ? "ALL" : "CHO_DUYET");
  const [requestDoctorFilter, setRequestDoctorFilter] = useState<
    number | undefined
  >(undefined);
  const [requestTypeFilter, setRequestTypeFilter] =
    useState<ShiftRequestTypeFilter>("ALL");

  useEffect(() => {
    if (urlTab === "requests") {
      setActiveTab("requests");
      if (urlIdYeuCau) {
        setRequestStatusFilter("ALL");
      }
    } else if (urlTab === "shifts") {
      setActiveTab("shifts");
    }
  }, [urlTab, urlIdYeuCau]);

  const handleTabChange = (tab: "shifts" | "requests") => {
    setActiveTab(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", tab);
      if (tab === "shifts") {
        next.delete("idYeuCau");
      }
      return next;
    });
  };

  const shiftQuery = useQuery({
    ...adminShiftPageQueryOptions({
      from: filterFromDate,
      through: filterThroughDate,
      doctorId: filterDoctorId,
      clinicId: filterClinicId,
      page: shiftPage,
    }),
    // Paging and filtering keep the old rows (dimmed) instead of blanking the table
    placeholderData: keepPreviousData,
  });

  const shiftPageData = shiftQuery.data?.duLieu;
  const shifts = shiftPageData?.noiDung ?? [];
  const totalShiftPages = shiftPageData?.tongSoTrang ?? 0;
  const totalShifts = shiftPageData?.tongSoPhanTu ?? 0;

  // A cancel or filter can shrink the list under the current page: step back to the last one
  useEffect(() => {
    if (shiftQuery.isPlaceholderData || !shiftPageData) return;
    if (shiftPage > 0 && shiftPage >= shiftPageData.tongSoTrang) {
      setShiftPage(Math.max(0, shiftPageData.tongSoTrang - 1));
    }
  }, [shiftPage, shiftPageData, shiftQuery.isPlaceholderData]);

  const doctorsQuery = useAdminDoctorOptions();
  const clinicsQuery = useAdminClinicOptions();
  const doctorOptions = doctorsQuery.data?.duLieu ?? [];
  const clinicOptions = clinicsQuery.data?.duLieu ?? [];

  const requestsQuery = useQuery({
    queryKey: ["booking", "admin-shift-requests", requestStatusFilter],
    queryFn: () =>
      bookingService.getYeuCauDoiLichQuanTri({
        // "Chờ duyệt" = still approvable (backend default quaHan=false); "Quá hạn duyệt" = shift already started
        ...(requestStatusFilter === "ALL"
          ? { tatCa: true }
          : requestStatusFilter === "QUA_HAN_DUYET"
            ? { trangThai: "CHO_DUYET" as const, quaHan: true }
            : { trangThai: requestStatusFilter }),
        trang: 0,
        kichThuoc: 100,
      }),
    // Only while the tab is open; the badge below has its own count query
    enabled: activeTab === "requests",
    // Requests turn past-due as time passes, so keep the list fresh like the badge
    refetchInterval: 60000,
    // A status change keeps the old rows (dimmed) instead of blanking the table
    placeholderData: keepPreviousData,
  });

  const pendingRequestsQuery = useQuery({
    ...adminPendingShiftRequestsCountQueryOptions(),
    refetchInterval: 30000,
  });

  // Actionable requests only (past-approval-date ones are excluded by the backend)
  const pendingCount = pendingRequestsQuery.data?.duLieu?.tongSoPhanTu ?? 0;

  const waitingAppointmentsQuery = useQuery(adminRescheduleNeededQueryOptions());

  const showFailure = (cause: unknown) => {
    const errorMsg =
      (cause as { response?: { data?: { thongDiep?: string } } }).response?.data
        ?.thongDiep ??
      (cause instanceof Error
        ? cause.message
        : vi
          ? "Thao tác thất bại."
          : "The operation failed.");
    setError(errorMsg);
    setMessage("");
    notifyAuth(
      "error",
      vi ? "Thao tác thất bại" : "Operation failed",
      errorMsg,
    );
  };

  const finish = async (text: string, keys: string[]) => {
    setError("");
    setMessage(text);
    notifyAuth("success", vi ? "Thành công" : "Success", text);
    await Promise.all(
      keys.map((key) => client.invalidateQueries({ queryKey: key.split("|") })),
    );
  };

  const handleCancelShiftSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cancellingShift) return;
    const trimmedReason = cancelReason.trim();
    if (!trimmedReason) {
      setError(
        vi
          ? "Vui lòng nhập lý do hủy ca."
          : "Please provide a reason for cancellation.",
      );
      return;
    }
    if (trimmedReason.length > 500) {
      setError(
        vi
          ? "Lý do hủy ca không được vượt quá 500 ký tự."
          : "Reason must not exceed 500 characters.",
      );
      return;
    }

    setIsCancelling(true);
    try {
      const result = await bookingService.huyCaLamViec(
        cancellingShift.idLichLamViec,
        { lyDo: trimmedReason },
      );
      if (!result.thanhCong) throw new Error(result.thongDiep);
      await finish(
        result.thongDiep ||
          (vi ? "Hủy ca làm việc thành công" : "Shift cancelled successfully"),
        ["booking|admin-shifts", "booking|admin-reschedule-needed"],
      );
      setCancellingShift(null);
      setCancelReason("");
    } catch (cause) {
      showFailure(cause);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleSaveEditShift = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingShift) return;
    const values = new FormData(event.currentTarget);
    try {
      const response = await bookingService.suaCaLamViec(
        editingShift.idLichLamViec,
        {
          idPhongKham: Number(values.get("idPhongKham")),
          gioBatDau: String(values.get("gioBatDau")),
          gioKetThuc: String(values.get("gioKetThuc")),
          soLuotToiDaMoiGio: Number(values.get("soLuotToiDaMoiGio")),
          thoiLuongLuotPhut: Number(values.get("thoiLuongLuotPhut")),
        },
      );
      if (!response.thanhCong) throw new Error(response.thongDiep);
      await finish(response.thongDiep, ["booking|admin-shifts"]);
      setEditingShift(null);
    } catch (cause) {
      showFailure(cause);
    }
  };

  const handleApproveRequest = async (id: number) => {
    try {
      const result = await bookingService.xuLyYeuCauDoiLich(
        id,
        { ghiChu: "" },
        true,
      );
      if (!result.thanhCong) throw new Error(result.thongDiep);
      await finish(result.thongDiep, [
        "booking|admin-shift-requests",
        "booking|admin-shifts",
      ]);
    } catch (cause) {
      showFailure(cause);
      // e.g. the shift started after the list loaded: refetch so the row moves to "Quá hạn duyệt"
      void client.invalidateQueries({
        queryKey: ["booking", "admin-shift-requests"],
      });
    }
  };

  const handleRejectRequest = async (id: number, reason: string) => {
    try {
      const result = await bookingService.xuLyYeuCauDoiLich(
        id,
        { ghiChu: reason },
        false,
      );
      if (!result.thanhCong) throw new Error(result.thongDiep);
      await finish(result.thongDiep, [
        "booking|admin-shift-requests",
        "booking|admin-shifts",
      ]);
    } catch (cause) {
      showFailure(cause);
    }
  };

  const handleResetFilters = () => {
    setShiftPage(0);
    setFilterFromDate(defaultFrom);
    setFilterThroughDate(defaultThrough);
    setFilterDoctorId(undefined);
    setFilterClinicId(undefined);
  };

  const isFiltered =
    filterFromDate !== defaultFrom ||
    filterThroughDate !== defaultThrough ||
    filterDoctorId !== undefined ||
    filterClinicId !== undefined;

  return (
    <section className={styles.sectionCard}>
      {/* 2 Dedicated Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 mb-6">
        <button
          type="button"
          onClick={() => handleTabChange("shifts")}
          className={`pb-3 px-4 text-sm font-bold flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 transition ${
            activeTab === "shifts"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <CalendarDays size={16} />
          <span>{vi ? "Lịch trực & Khám bệnh" : "Work Shifts & Schedule"}</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("requests")}
          className={`pb-3 px-4 text-sm font-bold flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 transition ${
            activeTab === "requests"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <CalendarClock size={16} />
          <span>
            {vi ? "Duyệt đổi ca / Nghỉ phép" : "Shift Change & Leave"}
          </span>
          {pendingCount > 0 && (
            <span className="ml-1 px-2 py-0.5 text-xs font-bold rounded-full bg-rose-500 text-white animate-pulse">
              {pendingCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === "requests" ? (
        <AdminShiftRequestsTab
          requests={requestsQuery.data?.duLieu?.noiDung ?? []}
          isLoading={requestsQuery.isLoading}
          isUpdating={requestsQuery.isPlaceholderData}
          doctors={doctorOptions}
          onApprove={handleApproveRequest}
          onReject={handleRejectRequest}
          highlightId={urlIdYeuCau}
          statusFilter={requestStatusFilter}
          onStatusFilterChange={setRequestStatusFilter}
          doctorFilter={requestDoctorFilter}
          onDoctorFilterChange={setRequestDoctorFilter}
          typeFilter={requestTypeFilter}
          onTypeFilterChange={setRequestTypeFilter}
        />
      ) : (
        <>
          {/* Filter toolbar & Action button */}
          <div className="mb-4 flex flex-col gap-2.5 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 lg:flex-row lg:items-end lg:justify-between text-xs">
            <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex flex-col gap-1 text-slate-700 font-medium">
                <span>{vi ? "Từ ngày" : "From date"}</span>
                <input
                  type="date"
                  value={filterFromDate}
                  onChange={(e) => {
                    setShiftPage(0);
                    setFilterFromDate(e.target.value);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1 text-slate-700 font-medium">
                <span>{vi ? "Đến ngày" : "To date"}</span>
                <input
                  type="date"
                  value={filterThroughDate}
                  onChange={(e) => {
                    setShiftPage(0);
                    setFilterThroughDate(e.target.value);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1 text-slate-700 font-medium">
                <span>{vi ? "Bác sĩ" : "Doctor"}</span>
                <select
                  value={filterDoctorId ?? ""}
                  onChange={(e) => {
                    setShiftPage(0);
                    setFilterDoctorId(
                      e.target.value ? Number(e.target.value) : undefined,
                    );
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                >
                  <option value="">
                    {vi ? "Tất cả bác sĩ" : "All doctors"}
                  </option>
                  {doctorOptions.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.hoTen} ({doc.tenChuyenKhoa ?? doc.hocVi ?? "Bác sĩ"})
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-slate-700 font-medium">
                <span>{vi ? "Phòng khám" : "Clinic"}</span>
                <select
                  value={filterClinicId ?? ""}
                  onChange={(e) => {
                    setShiftPage(0);
                    setFilterClinicId(
                      e.target.value ? Number(e.target.value) : undefined,
                    );
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                >
                  <option value="">
                    {vi ? "Tất cả phòng khám" : "All clinics"}
                  </option>
                  {clinicOptions.map((clinic) => (
                    <option key={clinic.id} value={clinic.id}>
                      {clinic.tenPhong} ({clinic.tenChuyenKhoa})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isFiltered && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex h-[34px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>{vi ? "Đặt lại" : "Reset"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsCreateShiftOpen(true)}
                className="inline-flex h-[34px] items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 text-xs font-bold text-white shadow-sm hover:bg-teal-800 transition-all hover:shadow-md whitespace-nowrap cursor-pointer"
              >
                <CalendarPlus size={15} />
                <span>{vi ? "Xếp ca lịch mới" : "Schedule New Shift"}</span>
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="mb-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="mb-3 text-sm text-emerald-800">
              {message}
            </p>
          )}

          <CreateShiftModal
            isOpen={isCreateShiftOpen}
            onClose={() => setIsCreateShiftOpen(false)}
            onSuccess={(summary) => finish(summary, ["booking|admin-shifts"])}
            doctors={doctorOptions}
            clinics={clinicOptions}
            minDate={defaultFrom}
            maxDate={defaultThrough}
          />

          <div
            className={`${styles.tableScroll} transition-opacity ${
              shiftQuery.isPlaceholderData ? "opacity-60" : ""
            }`}
          >
            <table className={styles.adminTable}>
              <thead>
                <tr>
                  <th>{vi ? "Thời gian" : "Time"}</th>
                  <th>{vi ? "Bác sĩ phụ trách" : "Attending Doctor"}</th>
                  <th>{vi ? "Tài khoản" : "Account"}</th>
                  <th>{vi ? "Phòng" : "Clinic"}</th>
                  <th>{vi ? "Đã đặt" : "Booked"}</th>
                  <th>{vi ? "Trạng thái" : "Status"}</th>
                  <th className="w-40 text-center">{vi ? "Thao tác" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {shifts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-8 text-center text-xs text-slate-500"
                    >
                      {shiftQuery.isLoading
                        ? vi
                          ? "Đang tải dữ liệu ca làm..."
                          : "Loading shifts..."
                        : vi
                          ? "Không có ca làm việc nào phù hợp với bộ lọc."
                          : "No work shifts matching current filter."}
                    </td>
                  </tr>
                ) : (
                  shifts.map((shift) => (
                    <tr key={shift.idLichLamViec}>
                      {/* Cột 1: THỜI GIAN (Gộp Ngày + Ca) */}
                      <td>
                        <div className="font-bold text-slate-800">
                          {formatDateDisplay(shift.ngay)}
                        </div>
                        <div className="text-[11px] text-slate-500 font-normal">
                          {shift.gioBatDau?.slice(0, 5)} -{" "}
                          {shift.gioKetThuc?.slice(0, 5)}
                        </div>
                      </td>

                      {/* Cột 2: BÁC SĨ PHỤ TRÁCH (Gộp Bác sĩ + Chuyên khoa) */}
                      <td>
                        <div className="font-bold text-slate-800">
                          {shift.bacSi?.hocVi ? `${shift.bacSi.hocVi} ` : ""}
                          {shift.bacSi.hoTen}
                        </div>
                        <div className="text-[11px] text-slate-500 font-normal">
                          {shift.tenChuyenKhoa ??
                            (shift.bacSi as { tenChuyenKhoa?: string })
                              ?.tenChuyenKhoa ??
                            "—"}
                        </div>
                      </td>

                      {/* Cột 3: Tài khoản (email đăng nhập của bác sĩ) */}
                      <td>
                        <span
                          className="block max-w-[220px] truncate text-slate-700"
                          title={shift.emailBacSi ?? undefined}
                        >
                          {shift.emailBacSi ?? "—"}
                        </span>
                      </td>

                      {/* Cột 4: Phòng */}
                      <td>
                        {shift.phongKham.tenPhong}
                      </td>

                      {/* Cột 5: Đã đặt */}
                      <td>
                        <span className="font-semibold text-slate-700">
                          {shift.soLuotDaDat}
                        </span>{" "}
                        / {shift.tongSoLuot}
                      </td>

                      {/* Cột 6: Trạng thái */}
                      <td>
                        {shift.trangThai === "HOAT_DONG" ? (
                          <span className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {vi ? "Hoạt động" : "Active"}
                          </span>
                        ) : shift.trangThai === "DA_HUY" ? (
                          <span className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            {vi ? "Đã hủy" : "Cancelled"}
                          </span>
                        ) : (
                          <span className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-600">
                            {shift.trangThai}
                          </span>
                        )}
                      </td>

                      {/* Cột 7: Thao tác (Nút Bệnh nhân ngoài + Nút 3 chấm Dropdown) */}
                      <td>
                        <div className="flex gap-1.5 items-center justify-center">
                          <button
                            className={styles.actionBtnTeal}
                            type="button"
                            onClick={() => setSelectedShiftForPatients(shift)}
                          >
                            <Users size={13} />
                            {vi ? "Bệnh nhân" : "Patients"}
                          </button>
                          {shift.trangThai === "HOAT_DONG" && (
                            <Dropdown
                              menu={{
                                items: [
                                  {
                                    key: "edit",
                                    label: vi ? "Sửa ca" : "Edit Shift",
                                    icon: <Edit3 size={14} />,
                                    onClick: () => setEditingShift(shift),
                                  },
                                  {
                                    type: "divider",
                                  },
                                  {
                                    key: "cancel",
                                    label: vi ? "Hủy ca" : "Cancel Shift",
                                    icon: <Trash2 size={14} />,
                                    danger: true,
                                    onClick: () => {
                                      setCancellingShift(shift);
                                      setCancelReason("");
                                    },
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
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={shiftPage}
            totalPages={totalShiftPages}
            totalElements={totalShifts}
            pageSize={SHIFT_PAGE_SIZE}
            onPageChange={setShiftPage}
          />

          <h3 className="mb-3 mt-8 font-semibold">
            {vi ? "Lịch hẹn cần đổi lịch" : "Appointments awaiting reschedule"}
          </h3>
          {(waitingAppointmentsQuery.data?.duLieu?.noiDung ?? []).length ===
          0 ? (
            <p className="text-xs text-slate-500 py-2">
              {vi
                ? "Không có lịch hẹn nào cần đổi lịch."
                : "No appointments awaiting reschedule."}
            </p>
          ) : (
            (waitingAppointmentsQuery.data?.duLieu?.noiDung ?? []).map(
              (appointment) => (
                <p
                  className="border-b border-slate-100 py-2 text-sm"
                  key={appointment.maPhieuKham}
                >
                  {appointment.ngay} · {appointment.gioKhamDuKien} ·{" "}
                  {appointment.hoTenBenhNhan} · {appointment.maTraCuu}
                </p>
              ),
            )
          )}
        </>
      )}

      {/* Modal Danh sách bệnh nhân của 1 ca khám */}
      {selectedShiftForPatients && (
        <ShiftPatientsModal
          shift={selectedShiftForPatients}
          onClose={() => setSelectedShiftForPatients(null)}
        />
      )}

      {/* Modal Sửa ca khám */}
      {editingShift && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 max-h-[100dvh] overflow-y-auto overscroll-contain sm:max-h-[90vh]"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {vi ? "Chỉnh sửa ca làm việc" : "Edit Work Shift"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingShift(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              {editingShift.bacSi.hoTen} · {editingShift.ngay}
            </p>
            <form
              onSubmit={handleSaveEditShift}
              className="grid gap-3 text-xs sm:grid-cols-2"
            >
              <label className="grid gap-1 sm:col-span-2">
                {vi ? "Phòng khám" : "Clinic Room"}
                <select
                  name="idPhongKham"
                  defaultValue={editingShift.phongKham.id}
                  required
                >
                  {clinicOptions
                    .filter((clinic) => clinic.trangThai === "HOAT_DONG")
                    .map((clinic) => (
                      <option value={clinic.id} key={clinic.id}>
                        {clinic.tenPhong} ({clinic.tenChuyenKhoa})
                      </option>
                    ))}
                </select>
              </label>
              <label className="grid gap-1">
                {vi ? "Giờ bắt đầu (HH:mm)" : "Start time"}
                <input
                  name="gioBatDau"
                  defaultValue={editingShift.gioBatDau}
                  required
                />
              </label>
              <label className="grid gap-1">
                {vi ? "Giờ kết thúc (HH:mm)" : "End time"}
                <input
                  name="gioKetThuc"
                  defaultValue={editingShift.gioKetThuc}
                  required
                />
              </label>
              <label className="grid gap-1">
                {vi ? "Lượt tối đa mỗi giờ" : "Capacity per hour"}
                <input
                  name="soLuotToiDaMoiGio"
                  type="number"
                  min={1}
                  max={30}
                  defaultValue={editingShift.soLuotToiDaMoiGio}
                  required
                />
              </label>
              <label className="grid gap-1">
                {vi ? "Thời lượng mỗi lượt (phút)" : "Slot duration (minutes)"}
                <input
                  name="thoiLuongLuotPhut"
                  type="number"
                  min={5}
                  max={60}
                  defaultValue={editingShift.thoiLuongLuotPhut}
                  required
                />
              </label>
              <div className="sm:col-span-2 flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0 mt-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingShift(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  {vi ? "Hủy" : "Cancel"}
                </button>
                <button type="submit" className={styles.actionBtn}>
                  {vi ? "Lưu thay đổi" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Hủy ca làm việc */}
      {cancellingShift && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 max-h-[100dvh] overflow-y-auto overscroll-contain sm:max-h-[90vh]"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-rose-700 flex items-center gap-2">
                <AlertTriangle size={18} className="text-rose-600" />
                <span>{vi ? "Hủy ca làm việc" : "Cancel Work Shift"}</span>
              </h3>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancellingShift(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 mb-3 text-xs space-y-1">
              <p className="font-semibold text-slate-800">
                {cancellingShift.bacSi.hoTen} ·{" "}
                {cancellingShift.phongKham.tenPhong}
              </p>
              <p className="text-slate-600">
                {vi ? "Ngày khám" : "Date"}:{" "}
                <strong>{cancellingShift.ngay}</strong> (
                {cancellingShift.gioBatDau} - {cancellingShift.gioKetThuc})
              </p>
              <p className="text-slate-600">
                {vi ? "Số lượt đã đặt" : "Booked slots"}:{" "}
                <strong>
                  {cancellingShift.soLuotDaDat}
                </strong>
                /{cancellingShift.tongSoLuot}
              </p>
            </div>

            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 mb-4 text-xs text-amber-800">
              {vi
                ? "Lưu ý: Hủy ca làm việc sẽ chuyển các lịch hẹn hợp lệ trong ca sang trạng thái cần đổi lịch, đồng thời thông báo cho bệnh nhân và bác sĩ."
                : "Note: Cancelling this shift will mark all active appointments as needing rescheduling and notify the patient and doctor."}
            </div>

            <form onSubmit={handleCancelShiftSubmit}>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {vi ? "Lý do hủy ca" : "Cancellation reason"}{" "}
                <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={3}
                maxLength={500}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder={
                  vi
                    ? "Nhập lý do hủy ca (tối đa 500 ký tự)..."
                    : "Enter reason for cancellation (max 500 chars)..."
                }
                className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500"
              />
              <div className="flex justify-between items-center text-[11px] text-slate-400 mt-1 mb-4">
                <span>
                  {vi
                    ? "Bắt buộc điền lý do theo quy định"
                    : "Reason is required by clinic policy"}
                </span>
                <span
                  className={
                    cancelReason.length > 500 ? "text-rose-600 font-bold" : ""
                  }
                >
                  {cancelReason.length}/500
                </span>
              </div>

              <div className="flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => setCancellingShift(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  {vi ? "Đóng" : "Close"}
                </button>
                <button
                  type="submit"
                  disabled={
                    !cancelReason.trim() ||
                    isCancelling ||
                    cancelReason.length > 500
                  }
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50 shadow-sm"
                >
                  {isCancelling
                    ? vi
                      ? "Đang xử lý..."
                      : "Processing..."
                    : vi
                      ? "Xác nhận hủy ca"
                      : "Confirm Cancel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
