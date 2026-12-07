import { useState, type FormEvent, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  AlertCircle,
  FileDown,
  ArrowRightLeft,
  Check,
  X,
  Calendar,
  Building,
  ExternalLink,
  Users,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { doctorBookingService } from "@/services/booking/doctorBookingService";
import { doctorService } from "@/services/catalog/doctorService";
import { notifyAuth } from "@/utils/authNotification";
import { formatFullDateWithWeekday } from "@/utils/dateFormatting";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { PastApprovalTag } from "@/shared/components/booking/PastApprovalTag";
import type {
  CaLamViecResponse,
  GuiYeuCauDoiLichRequest,
  TrangThaiYeuCau,
  YeuCauDoiLichResponse,
} from "@/types/booking.type";
import styles from "../../DoctorWorkspace.module.css";

function formatDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getShiftPeriod(startTime: string) {
  const startHour = Number.parseInt(startTime.slice(0, 2), 10);
  if (startHour < 12) return "MORNING";
  if (startHour < 17) return "AFTERNOON";
  return "EVENING";
}

function getApiErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = error.response;
    if (typeof response === "object" && response !== null && "data" in response) {
      const data = response.data;
      if (
        typeof data === "object" &&
        data !== null &&
        "thongDiep" in data &&
        typeof data.thongDiep === "string"
      ) {
        return data.thongDiep;
      }
    }
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

function RequestPagination({
  page,
  totalPages,
  lang,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  lang: string;
  onPageChange: (page: number) => void;
}) {
  return (
    <nav
      className={styles.requestPagination}
      aria-label={lang === "vi" ? "Phân trang yêu cầu" : "Request pagination"}
    >
      <button
        type="button"
        className={styles.secondaryButton}
        disabled={page <= 0}
        onClick={() => onPageChange(page - 1)}
        aria-label={lang === "vi" ? "Trang trước" : "Previous page"}
      >
        <ChevronLeft size={14} />
        <span>{lang === "vi" ? "Trước" : "Previous"}</span>
      </button>
      <span className={styles.requestPaginationLabel}>
        {lang === "vi"
          ? `Trang ${page + 1} / ${totalPages}`
          : `Page ${page + 1} / ${totalPages}`}
      </span>
      <button
        type="button"
        className={styles.secondaryButton}
        disabled={page + 1 >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label={lang === "vi" ? "Trang sau" : "Next page"}
      >
        <span>{lang === "vi" ? "Sau" : "Next"}</span>
        <ChevronRight size={14} />
      </button>
    </nav>
  );
}

export interface DoctorScheduleSectionProps {
  viewMode?: "schedule" | "shift-requests";
}

const REQUEST_STATUS_CONFIG: Record<
  TrangThaiYeuCau,
  { labelVi: string; labelEn: string; className: string }
> = {
  CHO_DONG_Y: {
    labelVi: "Chờ đồng nghiệp đồng ý",
    labelEn: "Awaiting colleague approval",
    className: styles.status_cho_dong_y,
  },
  CHO_DUYET: {
    labelVi: "Chờ phê duyệt",
    labelEn: "Pending Approval",
    className: styles.status_cho_duyet,
  },
  DA_DUYET: {
    labelVi: "Đã duyệt",
    labelEn: "Approved",
    className: styles.status_da_duyet,
  },
  TU_CHOI: {
    labelVi: "Quản lý từ chối",
    labelEn: "Declined",
    className: styles.status_tu_choi,
  },
  DA_RUT: {
    labelVi: "Đã rút đơn",
    labelEn: "Withdrawn",
    className: styles.status_da_rut,
  },
  DONG_NGHIEP_TU_CHOI: {
    labelVi: "Đồng nghiệp từ chối",
    labelEn: "Colleague declined",
    className: styles.status_dong_nghiep_tu_choi,
  },
};

const REQUEST_STATUS_OPTIONS: Array<{
  value: TrangThaiYeuCau | "ALL";
  labelVi: string;
  labelEn: string;
}> = [
  { value: "ALL", labelVi: "Tất cả", labelEn: "All" },
  { value: "CHO_DUYET", labelVi: "Chờ phê duyệt", labelEn: "Pending approval" },
  {
    value: "CHO_DONG_Y",
    labelVi: "Chờ đồng nghiệp đồng ý",
    labelEn: "Awaiting colleague approval",
  },
  { value: "DA_DUYET", labelVi: "Đã duyệt", labelEn: "Approved" },
  { value: "TU_CHOI", labelVi: "Bị từ chối", labelEn: "Rejected" },
  { value: "DA_RUT", labelVi: "Đã rút", labelEn: "Withdrawn" },
  {
    value: "DONG_NGHIEP_TU_CHOI",
    labelVi: "Đồng nghiệp từ chối",
    labelEn: "Colleague declined",
  },
];

const REQUESTS_PAGE_SIZE = 10;

export function DoctorScheduleSection({
  viewMode,
}: DoctorScheduleSectionProps = {}) {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [scheduleView, setScheduleView] = useState<"day" | "week">("week");
  const [scheduleDate, setScheduleDate] = useState(() => new Date());
  const [selectedShiftForDrawer, setSelectedShiftForDrawer] =
    useState<CaLamViecResponse | null>(null);

  const [requestMode, setRequestMode] = useState<"SINGLE" | "MULTI">("SINGLE");
  const [requestType, setRequestType] = useState<
    "XIN_NGHI" | "DOI_CA" | "NHUONG_CA"
  >("XIN_NGHI");
  const [selectedShiftId, setSelectedShiftId] = useState<number | "">(() => {
    const param = searchParams.get("shiftId");
    return param ? Number(param) : "";
  });
  const [selectedColleagueId, setSelectedColleagueId] = useState<number | "">("");
  const [selectedMultiShifts, setSelectedMultiShifts] = useState<number[]>([]);
  const [statusFilter, setStatusFilter] = useState<TrangThaiYeuCau | "ALL">(
    "ALL",
  );
  const [submittedRequestsPage, setSubmittedRequestsPage] = useState(0);
  const [transferredRequestsPage, setTransferredRequestsPage] = useState(0);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [confirmWithdrawAction, setConfirmWithdrawAction] = useState<
    | { type: "SINGLE"; id: number }
    | { type: "GROUP"; maNhom: string }
    | null
  >(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const [confirmTransferAction, setConfirmTransferAction] = useState<{
    id: number;
    type: "ACCEPT" | "DECLINE";
  } | null>(null);
  const [isProcessingTransfer, setIsProcessingTransfer] = useState(false);

  useEffect(() => {
    const shiftIdParam = searchParams.get("shiftId");
    if (shiftIdParam) {
      setSelectedShiftId(Number(shiftIdParam));
    }
  }, [searchParams]);

  const scheduleFrom = formatDateKey(
    new Date(scheduleDate.getTime() - 7 * 86_400_000),
  );
  const scheduleTo = formatDateKey(
    new Date(scheduleDate.getTime() + 14 * 86_400_000),
  );

  const { data: shiftsResponse, isLoading: isLoadingShifts } = useQuery({
    queryKey: ["booking", "doctor-shifts", scheduleFrom, scheduleTo],
    queryFn: () =>
      doctorBookingService.getLichTuanBacSi({
        tuNgay: scheduleFrom,
        denNgay: scheduleTo,
      }),
  });

  const { data: calendarAppointmentsResponse } = useQuery({
    queryKey: [
      "booking",
      "doctor-calendar-appointments",
      scheduleFrom,
      scheduleTo,
    ],
    queryFn: () =>
      doctorBookingService.getLichHenLichBacSi({
        tuNgay: scheduleFrom,
        denNgay: scheduleTo,
      }),
    enabled: viewMode !== "shift-requests",
  });

  const ownShiftRequestsQuery = useQuery({
    queryKey: [
      "booking",
      "doctor-shift-requests",
      statusFilter,
      submittedRequestsPage,
    ],
    queryFn: async () => {
      const response = await doctorBookingService.getYeuCauDoiLichBacSi({
        ...(statusFilter === "ALL" ? {} : { trangThai: statusFilter }),
        trang: submittedRequestsPage,
        kichThuoc: REQUESTS_PAGE_SIZE,
      });
      if (!response.thanhCong || !response.duLieu) {
        throw new Error(response.thongDiep || "Unable to load shift requests.");
      }
      return response.duLieu;
    },
    enabled: viewMode !== "schedule",
  });

  const transferredShiftsQuery = useQuery({
    queryKey: ["booking", "doctor-transferred-shifts", transferredRequestsPage],
    queryFn: async () => {
      const response = await doctorBookingService.getYeuCauNhuongCaBacSi({
        trangThai: "CHO_DONG_Y",
        trang: transferredRequestsPage,
        kichThuoc: REQUESTS_PAGE_SIZE,
      });
      if (!response.thanhCong || !response.duLieu) {
        throw new Error(
          response.thongDiep || "Unable to load transferred shifts.",
        );
      }
      return response.duLieu;
    },
    enabled: viewMode !== "schedule",
  });

  const doctorProfileQuery = useQuery({
    queryKey: ["catalog", "doctor-self-profile"],
    queryFn: async () => {
      const response = await doctorService.getHoSoBacSiToi();
      if (!response.thanhCong || !response.duLieu) {
        throw new Error(response.thongDiep || "Unable to load doctor profile.");
      }
      return response.duLieu;
    },
    enabled: viewMode !== "schedule",
  });

  const doctorSpecialtyId = doctorProfileQuery.data?.idChuyenKhoa;
  const currentDoctorId = doctorProfileQuery.data?.id;
  const doctorsQuery = useQuery({
    queryKey: ["catalog", "doctors-selection", doctorSpecialtyId],
    queryFn: async () => {
      if (doctorSpecialtyId === undefined) {
        throw new Error("Doctor specialty is not available.");
      }
      const response = await doctorService.getDanhSachBacSi({
        idChuyenKhoa: doctorSpecialtyId,
        trang: 0,
        kichThuoc: 100,
      });
      if (!response.thanhCong || !response.duLieu) {
        throw new Error(response.thongDiep || "Unable to load doctors.");
      }
      return response.duLieu;
    },
    enabled: viewMode !== "schedule" && doctorSpecialtyId !== undefined,
  });

  const shifts = shiftsResponse?.duLieu ?? [];
  const calendarAppointments = calendarAppointmentsResponse?.duLieu ?? [];
  const ownShiftRequests = ownShiftRequestsQuery.data?.noiDung ?? [];
  const transferredShifts = transferredShiftsQuery.data?.noiDung ?? [];
  const doctors = (doctorsQuery.data?.noiDung ?? []).filter(
    (doctor) =>
      doctor.idChuyenKhoa === doctorSpecialtyId &&
      doctor.id !== currentDoctorId,
  );
  const selectedShiftForRequest =
    typeof selectedShiftId === "number"
      ? shifts.find((shift) => shift.idLichLamViec === selectedShiftId) ?? null
      : null;
  const colleagueSelectionPlaceholder = doctorProfileQuery.isLoading
    ? lang === "vi"
      ? "Đang tải chuyên khoa..."
      : "Loading specialty..."
    : doctorProfileQuery.isError
      ? lang === "vi"
        ? "Không thể tải chuyên khoa bác sĩ"
        : "Could not load your specialty"
      : doctorsQuery.isLoading
        ? lang === "vi"
          ? "Đang tải bác sĩ cùng chuyên khoa..."
          : "Loading same-specialty doctors..."
        : doctorsQuery.isError
          ? lang === "vi"
            ? "Không thể tải danh sách bác sĩ"
            : "Could not load doctors"
          : doctors.length === 0
            ? lang === "vi"
              ? "Không có bác sĩ khác cùng chuyên khoa"
              : "No other doctors in your specialty"
            : lang === "vi"
              ? "-- Chọn bác sĩ nhận ca --"
              : "-- Select recipient doctor --";
  const submittedRequestsTotalPages =
    ownShiftRequestsQuery.data?.tongSoTrang ?? 0;
  const transferredRequestsTotalPages =
    transferredShiftsQuery.data?.tongSoTrang ?? 0;

  useEffect(() => {
    if (submittedRequestsPage >= submittedRequestsTotalPages) {
      setSubmittedRequestsPage(Math.max(0, submittedRequestsTotalPages - 1));
    }
  }, [submittedRequestsPage, submittedRequestsTotalPages]);

  useEffect(() => {
    if (transferredRequestsPage >= transferredRequestsTotalPages) {
      setTransferredRequestsPage(Math.max(0, transferredRequestsTotalPages - 1));
    }
  }, [transferredRequestsPage, transferredRequestsTotalPages]);

  const handleExportPdf = async () => {
    try {
      setIsExportingPdf(true);
      const data = await doctorBookingService.xuatPdfLichLamViecBacSi({
        tuNgay: scheduleFrom,
        denNgay: scheduleTo,
      });
      if (!(data instanceof Blob)) throw new Error("pdf-not-blob");
      const url = window.URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lich-lam-viec-${scheduleFrom}-${scheduleTo}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      notifyAuth(
        "success",
        lang === "vi" ? "Xuất lịch thành công" : "Export successful",
        lang === "vi"
          ? "Tệp PDF lịch làm việc đã sẵn sàng để tải hoặc in."
          : "Work schedule PDF is ready.",
      );
    } catch (cause) {
      // The PDF endpoint answers with a Blob even on error; its JSON body holds thongDiep.
      let message = "";
      const body = (cause as { response?: { data?: unknown } })?.response?.data;
      if (body instanceof Blob) {
        try {
          const parsed: unknown = JSON.parse(await body.text());
          const thongDiep = (parsed as { thongDiep?: unknown } | null)?.thongDiep;
          if (typeof thongDiep === "string") message = thongDiep;
        } catch {
          message = "";
        }
      }
      notifyAuth(
        "error",
        lang === "vi" ? "Không xuất được PDF" : "PDF export failed",
        message ||
          (lang === "vi"
            ? "Máy chủ không tạo được tệp PDF lịch làm việc. Vui lòng thử lại sau."
            : "The server could not create the schedule PDF. Please try again later."),
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const executeWithdraw = async () => {
    if (!confirmWithdrawAction) return;
    try {
      setIsWithdrawing(true);
      const response =
        confirmWithdrawAction.type === "GROUP"
          ? await doctorBookingService.rutNhomYeuCauDoiLichBacSi(
              confirmWithdrawAction.maNhom,
            )
          : await doctorBookingService.rutYeuCauDoiLichBacSi(
              confirmWithdrawAction.id,
            );
      if (!response.thanhCong || !response.duLieu) {
        throw new Error(response.thongDiep || "Unable to withdraw request.");
      }
      await queryClient.invalidateQueries({
        queryKey: ["booking", "doctor-shift-requests"],
      });
      notifyAuth(
        "info",
        confirmWithdrawAction.type === "GROUP"
          ? lang === "vi"
            ? "Đã rút nhóm yêu cầu"
            : "Request group withdrawn"
          : lang === "vi"
            ? "Đã rút yêu cầu"
            : "Request withdrawn",
        confirmWithdrawAction.type === "GROUP"
          ? lang === "vi"
            ? "Các yêu cầu nghỉ trong nhóm đã được rút."
            : "The leave requests in this group were withdrawn."
          : lang === "vi"
            ? "Yêu cầu đổi lịch đã được rút lại thành công."
            : "Shift change request withdrawn.",
      );
    } catch (error: unknown) {
      notifyAuth(
        "error",
        lang === "vi" ? "Không thể rút yêu cầu" : "Could not withdraw request",
        getApiErrorMessage(error, "Request failed"),
      );
    } finally {
      setIsWithdrawing(false);
      setConfirmWithdrawAction(null);
    }
  };

  const handleProcessTransfer = async () => {
    if (!confirmTransferAction) return;
    try {
      setIsProcessingTransfer(true);
      if (confirmTransferAction.type === "ACCEPT") {
        const response = await doctorBookingService.dongYNhuongCaBacSi(
          confirmTransferAction.id,
        );
        if (!response.thanhCong || !response.duLieu) {
          throw new Error(response.thongDiep || "Unable to accept shift.");
        }
        notifyAuth(
          "success",
          lang === "vi" ? "Đã nhận ca" : "Shift accepted",
          lang === "vi"
            ? "Bạn đã đồng ý nhận ca trực từ đồng nghiệp."
            : "Transferred shift accepted.",
        );
      } else {
        const response = await doctorBookingService.tuChoiNhuongCaBacSi(
          confirmTransferAction.id,
        );
        if (!response.thanhCong || !response.duLieu) {
          throw new Error(response.thongDiep || "Unable to decline shift.");
        }
        notifyAuth(
          "info",
          lang === "vi" ? "Đã từ chối" : "Shift declined",
          lang === "vi"
            ? "Đã từ chối nhận ca trực nhường."
            : "Transferred shift declined.",
        );
      }
      await queryClient.invalidateQueries({
        queryKey: ["booking", "doctor-transferred-shifts"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["booking", "doctor-shifts"],
      });
    } catch (err: unknown) {
      notifyAuth(
        "error",
        lang === "vi" ? "Thao tác thất bại" : "Action failed",
        getApiErrorMessage(err, "Failed to process transferred shift"),
      );
    } finally {
      setIsProcessingTransfer(false);
      setConfirmTransferAction(null);
    }
  };

  const weekStart = new Date(scheduleDate);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  weekStart.setHours(0, 0, 0, 0);

  const calendarDays = Array.from(
    { length: scheduleView === "day" ? 1 : 7 },
    (_, index) => {
      const date = new Date(scheduleView === "day" ? scheduleDate : weekStart);
      if (scheduleView === "week") date.setDate(date.getDate() + index);
      return date;
    },
  );

  const calendarTitle =
    scheduleView === "day"
      ? formatFullDateWithWeekday(scheduleDate, lang)
      : new Intl.DateTimeFormat(lang, {
          month: "long",
          year: "numeric",
        }).format(scheduleDate);

  // Calculate week stats
  const weekEnd = new Date(weekStart.getTime() + 7 * 86_400_000);
  const shiftsInWeek = shifts.filter((s) => {
    const d = new Date(s.ngay);
    return d >= weekStart && d < weekEnd;
  });
  const totalHoursInWeek = shiftsInWeek.reduce((sum, s) => {
    const [sh, sm] = (s.gioBatDau || "08:00").split(":").map(Number);
    const [eh, em] = (s.gioKetThuc || "11:30").split(":").map(Number);
    const diff = (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0));
    return sum + Math.max(0, diff / 60);
  }, 0);

  const moveCalendar = (direction: number) => {
    setScheduleDate((current) => {
      const next = new Date(current);
      next.setDate(
        next.getDate() + direction * (scheduleView === "day" ? 1 : 7),
      );
      return next;
    });
  };

  const isToday = (date: Date) =>
    date.toDateString() === new Date().toDateString();

  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const minDateStr = formatDateKey(tomorrow);
  const maxDateLimit = new Date();
  maxDateLimit.setDate(maxDateLimit.getDate() + 42);
  const maxDateStr = formatDateKey(maxDateLimit);

  const submitShiftRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormErrors({});
    const form = event.currentTarget;
    const formData = new FormData(form);
    const reason = String(formData.get("reason") || "").trim();

    const newErrors: Record<string, string> = {};

    if (!reason) {
      newErrors.reason =
        lang === "vi" ? "Vui lòng nhập lý do." : "Please enter a reason.";
    } else if (reason.length > 1000) {
      newErrors.reason =
        lang === "vi"
          ? "Lý do không được vượt quá 1000 ký tự."
          : "Reason must not exceed 1000 characters.";
    }

    if (requestMode === "MULTI") {
      if (selectedMultiShifts.length === 0) {
        newErrors.multiShifts =
          lang === "vi"
            ? "Vui lòng chọn ít nhất 1 ca để xin nghỉ."
            : "Please select at least one shift.";
      } else if (selectedMultiShifts.length > 50) {
        newErrors.multiShifts =
          lang === "vi"
            ? "Mỗi lần chỉ có thể xin nghỉ tối đa 50 ca."
            : "You can request leave for up to 50 shifts at a time.";
      }

      if (Object.keys(newErrors).length > 0) {
        setFormErrors(newErrors);
        return;
      }

      try {
        setIsSubmittingRequest(true);
        const response = await doctorBookingService.xinNghiNhieuCaBacSi({
          cacIdLichLamViec: selectedMultiShifts,
          lyDo: reason,
        });
        if (!response.thanhCong || !response.duLieu) {
          throw new Error(
            response.thongDiep || "Unable to submit leave requests.",
          );
        }
        const submittedCount = response.duLieu.length;

        form.reset();
        setSelectedMultiShifts([]);
        setFormErrors({});
        setSubmittedRequestsPage(0);
        await queryClient.invalidateQueries({
          queryKey: ["booking", "doctor-shift-requests"],
        });

        notifyAuth(
          "success",
          lang === "vi" ? "Đã gửi yêu cầu nghỉ" : "Leave request submitted",
          lang === "vi"
            ? `Đã gửi thành công yêu cầu xin nghỉ cho ${submittedCount} ca.`
            : `Successfully submitted leave request for ${submittedCount} shifts.`,
        );
      } catch (error: unknown) {
        notifyAuth(
          "error",
          lang === "vi" ? "Gửi yêu cầu thất bại" : "Request submission failed",
          getApiErrorMessage(error, "Request failed"),
        );
      } finally {
        setIsSubmittingRequest(false);
      }
      return;
    }

    const shiftId = Number(formData.get("idLichLamViec") || selectedShiftId);
    const currentShift = shifts.find((shift) => shift.idLichLamViec === shiftId);

    if (!shiftId || !currentShift) {
      newErrors.idLichLamViec =
        lang === "vi" ? "Vui lòng chọn ca làm việc." : "Please choose a shift.";
    } else {
      if (currentShift.trangThai !== "HOAT_DONG") {
        newErrors.idLichLamViec =
          lang === "vi"
            ? "Ca làm việc này không thể chỉnh sửa."
            : "This shift cannot be modified.";
      }
      const shiftStart = new Date(
        `${currentShift.ngay}T${currentShift.gioBatDau}`,
      );
      const now = Date.now();
      if (shiftStart.getTime() < now + 24 * 60 * 60 * 1000) {
        newErrors.idLichLamViec =
          lang === "vi"
            ? "Ca làm việc này bắt đầu trong vòng 24 giờ tới, đã quá hạn gửi yêu cầu (theo quy định bệnh viện)."
            : "This shift starts within 24 hours. Request submission deadline has passed.";
      }
    }

    let ngayMongMuon: string | undefined;
    let gioBatDauMongMuon: string | undefined;
    let gioKetThucMongMuon: string | undefined;
    let idPhongKhamMongMuon: number | undefined;
    let idBacSiNhan: number | undefined;

    if (requestType === "DOI_CA") {
      ngayMongMuon = String(formData.get("ngayMongMuon") || "");
      const rawStart = String(formData.get("gioBatDauMongMuon") || "");
      const rawEnd = String(formData.get("gioKetThucMongMuon") || "");
      gioBatDauMongMuon = rawStart
        ? rawStart.length === 5
          ? `${rawStart}:00`
          : rawStart
        : undefined;
      gioKetThucMongMuon = rawEnd
        ? rawEnd.length === 5
          ? `${rawEnd}:00`
          : rawEnd
        : undefined;
      const phongVal = formData.get("idPhongKhamMongMuon");
      idPhongKhamMongMuon = phongVal ? Number(phongVal) : undefined;

      if (!ngayMongMuon) {
        newErrors.ngayMongMuon =
          lang === "vi"
            ? "Vui lòng chọn ngày mong muốn."
            : "Please choose requested date.";
      }

      if (!gioBatDauMongMuon) {
        newErrors.gioBatDauMongMuon =
          lang === "vi"
            ? "Vui lòng chọn giờ bắt đầu."
            : "Please choose start time.";
      }

      if (!gioKetThucMongMuon) {
        newErrors.gioKetThucMongMuon =
          lang === "vi"
            ? "Vui lòng chọn giờ kết thúc."
            : "Please choose end time.";
      } else if (gioBatDauMongMuon && gioKetThucMongMuon <= gioBatDauMongMuon) {
        newErrors.gioKetThucMongMuon =
          lang === "vi"
            ? "Giờ kết thúc mong muốn phải sau giờ bắt đầu mong muốn."
            : "Requested end time must be after start time.";
      }

      if (ngayMongMuon && gioBatDauMongMuon) {
        const targetStart = new Date(`${ngayMongMuon}T${gioBatDauMongMuon}`);
        const now = Date.now();
        if (targetStart.getTime() < now + 24 * 60 * 60 * 1000) {
          newErrors.ngayMongMuon =
            lang === "vi"
              ? "Ca mong muốn phải cách hiện tại ít nhất 24 giờ."
              : "Requested shift must be at least 24 hours in the future.";
        }
      }

      if (
        currentShift &&
        ngayMongMuon &&
        gioBatDauMongMuon &&
        gioKetThucMongMuon
      ) {
        const sameDate = ngayMongMuon === currentShift.ngay;
        const sameStart =
          gioBatDauMongMuon.slice(0, 5) === currentShift.gioBatDau.slice(0, 5);
        const sameEnd =
          gioKetThucMongMuon.slice(0, 5) ===
          currentShift.gioKetThuc.slice(0, 5);
        const currentRoomId = currentShift.phongKham.id;
        const sameRoom =
          !idPhongKhamMongMuon || idPhongKhamMongMuon === currentRoomId;

        if (sameDate && sameStart && sameEnd && sameRoom) {
          newErrors.ngayMongMuon =
            lang === "vi"
              ? "Ca mong muốn trùng hoàn toàn với ca hiện tại."
              : "Requested shift matches the current shift.";
        }
      }
    } else if (requestType === "NHUONG_CA") {
      const docVal = formData.get("idBacSiNhan");
      const recipientDoctorId = docVal ? Number(docVal) : undefined;
      const recipientDoctor = doctors.find(
        (doctor) =>
          doctor.id === recipientDoctorId &&
          doctor.idChuyenKhoa === doctorSpecialtyId &&
          doctor.id !== currentDoctorId,
      );
      if (!recipientDoctor) {
        newErrors.idBacSiNhan =
          lang === "vi"
            ? "Vui lòng chọn bác sĩ cùng chuyên khoa để nhận ca."
            : "Please select a recipient doctor from the same specialty.";
      } else {
        idBacSiNhan = recipientDoctor.id;
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setFormErrors(newErrors);
      return;
    }

    try {
      setIsSubmittingRequest(true);
      const request: GuiYeuCauDoiLichRequest = {
        idLichLamViec: shiftId,
        loaiYeuCau: requestType,
        lyDo: reason,
        ...(requestType === "DOI_CA"
          ? {
              ngayMongMuon,
              gioBatDauMongMuon,
              gioKetThucMongMuon,
              idPhongKhamMongMuon,
            }
          : {}),
        ...(requestType === "NHUONG_CA" ? { idBacSiNhan } : {}),
      };
      const response = await doctorBookingService.guiYeuCauDoiLich(request);
      if (!response.thanhCong || !response.duLieu) {
        throw new Error(response.thongDiep || "Unable to submit request.");
      }

      form.reset();
      setFormErrors({});
      setSelectedShiftId("");
      setSelectedColleagueId("");
      setRequestType("XIN_NGHI");
      setSubmittedRequestsPage(0);
      await queryClient.invalidateQueries({
        queryKey: ["booking", "doctor-shift-requests"],
      });
      notifyAuth(
        "success",
        lang === "vi" ? "Đã gửi yêu cầu" : "Request submitted",
        response.thongDiep ||
          (lang === "vi"
            ? "Yêu cầu đã được gửi đến ban quản trị."
            : "Request has been submitted for review."),
      );
    } catch (error: unknown) {
      notifyAuth(
        "error",
        lang === "vi" ? "Gửi yêu cầu thất bại" : "Request submission failed",
        getApiErrorMessage(error, "Request failed"),
      );
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const filteredRequests = ownShiftRequests;

  return (
    <section className={styles.workspace}>
      <div className={styles.pageHeading}>
        <div>
          <h1>
            {viewMode === "shift-requests"
              ? lang === "vi"
                ? "Yêu cầu đổi / nghỉ ca"
                : "Shift Requests"
              : lang === "vi"
                ? "Lịch làm việc cá nhân"
                : "Personal Work Schedule"}
          </h1>
          <p>
            {viewMode === "shift-requests"
              ? lang === "vi"
                ? "Gửi đơn xin nghỉ, đổi ca hoặc nhường ca cho đồng nghiệp và theo dõi phê duyệt."
                : "Submit leave, shift change or transfer requests, and track approvals."
              : lang === "vi"
                ? "Xem ca trực được phân công và số lượng bệnh nhân đã đặt."
                : "Review your assigned duty shifts and confirmed patient bookings."}
          </p>
        </div>
        {viewMode !== "shift-requests" && (
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              {isExportingPdf ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <FileDown size={15} />
              )}
              <span>{lang === "vi" ? "Xuất PDF" : "Export PDF"}</span>
            </button>
            <div
              className={styles.segmented}
              role="group"
              aria-label={lang === "vi" ? "Chế độ xem lịch" : "Schedule view"}
            >
              <button
                type="button"
                className={scheduleView === "day" ? styles.selected : ""}
                aria-pressed={scheduleView === "day"}
                onClick={() => setScheduleView("day")}
              >
                {lang === "vi" ? "Ngày" : "Day"}
              </button>
              <button
                type="button"
                className={scheduleView === "week" ? styles.selected : ""}
                aria-pressed={scheduleView === "week"}
                onClick={() => setScheduleView("week")}
              >
                {lang === "vi" ? "Tuần" : "Week"}
              </button>
            </div>
          </div>
        )}
      </div>

      {viewMode !== "shift-requests" && (
        <section
          className={styles.calendar}
          aria-label={lang === "vi" ? "Lịch làm việc" : "Work calendar"}
        >
          <div className={styles.calendarToolbar}>
            <div className={styles.calendarNavigation}>
              <button
                type="button"
                onClick={() => moveCalendar(-1)}
                aria-label={
                  lang === "vi" ? "Khoảng thời gian trước" : "Previous period"
                }
              >
                <ChevronLeft size={17} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => setScheduleDate(new Date())}>
                {lang === "vi" ? "Hôm nay" : "Today"}
              </button>
              <button
                type="button"
                onClick={() => moveCalendar(1)}
                aria-label={
                  lang === "vi" ? "Khoảng thời gian tiếp theo" : "Next period"
                }
              >
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <h2 style={{ margin: 0 }}>{calendarTitle}</h2>
              {scheduleView === "week" && (
                <span className={styles.weekSummaryBadge}>
                  {shiftsInWeek.length}{" "}
                  {lang === "vi" ? "ca trực" : "shifts"} ·{" "}
                  {totalHoursInWeek % 1 === 0
                    ? totalHoursInWeek
                    : totalHoursInWeek.toFixed(1)}{" "}
                  {lang === "vi" ? "giờ trực" : "hours"}
                </span>
              )}
            </div>
          </div>

          <div
            className={`${styles.calendarGrid} ${scheduleView === "day" ? styles.calendarDay : ""}`}
          >
            {calendarDays.map((date) => {
              const shiftDateKey = formatDateKey(date);
              const dayShifts = shifts.filter(
                (shift) => shift.ngay === shiftDateKey,
              );
              const dayAppointments = calendarAppointments.filter(
                (appointment) => appointment.ngay === shiftDateKey,
              );
              const dayLabel = new Intl.DateTimeFormat(lang, {
                weekday: "short",
              }).format(date);
              const dateLabel = new Intl.DateTimeFormat(lang, {
                day: "numeric",
                month: "short",
              }).format(date);

              return (
                <div
                  className={`${styles.calendarDayCell} ${isToday(date) ? styles.calendarToday : ""}`}
                  key={date.toISOString()}
                  onClick={() => {
                    setScheduleDate(date);
                    setScheduleView("day");
                  }}
                  role="region"
                  aria-label={`${dayLabel} ${dateLabel}`}
                  style={{ cursor: "pointer" }}
                >
                  <span className={styles.calendarDayName}>{dayLabel}</span>
                  <strong className={styles.calendarDate}>
                    {date.getDate()}
                  </strong>
                  {isLoadingShifts ? (
                    <span className={styles.calendarOff}>
                      {lang === "vi" ? "Đang tải..." : "Loading..."}
                    </span>
                  ) : dayShifts.length ? (
                    <div className={styles.calendarShiftsWrapper}>
                      {dayShifts.map((shift) => {
                        const sid = shift.idLichLamViec;
                        const isMorning =
                          getShiftPeriod(shift.gioBatDau) === "MORNING";
                        const shiftCardClass = isMorning
                          ? styles.calendarShiftMorning
                          : styles.calendarShiftAfternoon;
                        const roomName = shift.phongKham.tenPhong;
                        const booked = shift.soLuotDaDat;
                        const total = shift.tongSoLuot;
                        const percent =
                          total > 0
                            ? Math.min(100, Math.round((booked / total) * 100))
                            : 0;

                        return (
                          <div
                            key={sid}
                            className={`${styles.calendarShiftCard} ${shiftCardClass}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedShiftForDrawer(shift);
                            }}
                            title={
                              lang === "vi"
                                ? "Nhấp để xem chi tiết ca trực"
                                : "Click to view shift details"
                            }
                          >
                            <span className={styles.calendarShiftTime}>
                              <Clock3 size={11} aria-hidden="true" />
                              {shift.gioBatDau.slice(0, 5)} -{" "}
                              {shift.gioKetThuc.slice(0, 5)}
                            </span>
                            <span className={styles.calendarShiftRoom}>
                              {roomName}
                            </span>
                            <div className={styles.shiftProgressBar}>
                              <div
                                className={styles.shiftProgressFill}
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                            <small
                              style={{
                                fontSize: "9px",
                                marginTop: "1px",
                                opacity: 0.85,
                              }}
                            >
                              {booked}/{total} {lang === "vi" ? "ca" : "slots"}
                            </small>
                          </div>
                        );
                      })}
                      {dayAppointments.length > 0 && (
                        <div style={{ marginTop: "4px" }}>
                          {dayAppointments.map((appointment) => (
                            <small
                              key={appointment.maPhieuKham}
                              style={{
                                display: "block",
                                fontSize: "9px",
                                color: "#475569",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {appointment.gioKhamDuKien} ·{" "}
                              {appointment.hoTenBenhNhan}
                            </small>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className={styles.calendarOff}>
                      {lang === "vi" ? "Không có ca" : "No shift"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2-Column Layout for Shift Requests */}
      {viewMode !== "schedule" && (
        <div className={styles.shiftRequests2Col}>
          <div className={styles.shiftRequestsColumn}>
            <section className={`${styles.panel} ${styles.transferredPanel}`}>
              <div className={styles.requestPanelHeader}>
                <div className={styles.requestPanelTitle}>
                  <ArrowRightLeft size={18} aria-hidden="true" />
                  <h2>
                    {lang === "vi"
                      ? "Ca trực được nhường từ đồng nghiệp"
                      : "Shifts transferred from colleagues"}
                  </h2>
                </div>
                <span className={styles.requestCount}>
                  {transferredShiftsQuery.data?.tongSoPhanTu ??
                    transferredShifts.length}{" "}
                  {lang === "vi" ? "yêu cầu" : "requests"}
                </span>
              </div>

              {transferredShiftsQuery.isLoading ? (
                <div className={styles.requestState} role="status">
                  <Loader2 size={18} className="animate-spin" />
                  <span>
                    {lang === "vi"
                      ? "Đang tải yêu cầu nhường ca..."
                      : "Loading transfer requests..."}
                  </span>
                </div>
              ) : transferredShiftsQuery.isError ? (
                <div className={styles.requestStateError} role="alert">
                  <AlertCircle size={18} />
                  <span>
                    {getApiErrorMessage(
                      transferredShiftsQuery.error,
                      lang === "vi"
                        ? "Không thể tải yêu cầu nhường ca."
                        : "Unable to load transfer requests.",
                    )}
                  </span>
                  <button
                    type="button"
                    className={styles.textButton}
                    onClick={() => void transferredShiftsQuery.refetch()}
                  >
                    {lang === "vi" ? "Thử lại" : "Retry"}
                  </button>
                </div>
              ) : transferredShifts.length === 0 ? (
                <p className={styles.emptyNotice}>
                  {lang === "vi"
                    ? "Không có yêu cầu nhường ca đang chờ bạn."
                    : "No shift transfer requests are waiting for you."}
                </p>
              ) : (
                <div className={styles.requestList}>
                  {transferredShifts.map(
                    (request: YeuCauDoiLichResponse) => {
                      const statusConfig =
                        REQUEST_STATUS_CONFIG[request.trangThai];
                      return (
                        <article
                          className={styles.requestItem}
                          key={request.id}
                        >
                          <div className={styles.requestItemContent}>
                            <div className={styles.requestItemHeader}>
                              <strong>
                                {request.ca.ngay} ·{" "}
                                {request.ca.gioBatDau.slice(0, 5)} -{" "}
                                {request.ca.gioKetThuc.slice(0, 5)}
                              </strong>
                              <span className="inline-flex flex-wrap items-center justify-end gap-1">
                                <span
                                  className={`${styles.status} ${statusConfig.className}`}
                                >
                                  {lang === "vi"
                                    ? statusConfig.labelVi
                                    : statusConfig.labelEn}
                                </span>
                                {request.quaHanDuyet && <PastApprovalTag />}
                              </span>
                            </div>
                            <div className={styles.requestDetails}>
                              <span>
                                <Building size={14} aria-hidden="true" />
                                {request.ca.phongKham.tenPhong}
                              </span>
                              <span>
                                <Users size={14} aria-hidden="true" />
                                {request.ca.soLuotDaDat}/
                                {request.ca.tongSoLuot}{" "}
                                {lang === "vi" ? "lượt đã đặt" : "booked"}
                              </span>
                              <span>
                                {lang === "vi" ? "Từ BS." : "From Dr."}{" "}
                                {request.bacSi.hoTen}
                              </span>
                            </div>
                            <p>
                              <strong>
                                {lang === "vi" ? "Lý do:" : "Reason:"}
                              </strong>{" "}
                              {request.lyDo || "—"}
                            </p>
                            {request.ghiChuXuLy && (
                              <p className={styles.requestNote}>
                                <strong>
                                  {lang === "vi"
                                    ? "Ghi chú xử lý:"
                                    : "Processing note:"}
                                </strong>{" "}
                                {request.ghiChuXuLy}
                              </p>
                            )}
                            {request.quaHanDuyet && (
                              <p className={`${styles.requestNote} text-orange-700`}>
                                {lang === "vi"
                                  ? "Ca đã bắt đầu nên không nhận được nữa. Hãy từ chối để đóng yêu cầu."
                                  : "The shift has started, so it can no longer be accepted. Decline to close the request."}
                              </p>
                            )}
                          </div>
                          <div className={styles.requestActions}>
                            <button
                              type="button"
                              className={`${styles.primaryButton} ${styles.acceptButton} disabled:opacity-50 disabled:cursor-not-allowed`}
                              // Backend refuses to hand over a shift that has started (CA_KHONG_SUA_DUOC)
                              disabled={request.quaHanDuyet}
                              title={
                                request.quaHanDuyet
                                  ? lang === "vi"
                                    ? "Ca đã bắt đầu, không nhận được nữa"
                                    : "The shift has started; it can no longer be accepted"
                                  : undefined
                              }
                              onClick={() =>
                                setConfirmTransferAction({
                                  id: request.id,
                                  type: "ACCEPT",
                                })
                              }
                            >
                              <Check size={14} />
                              <span>
                                {lang === "vi" ? "Nhận ca" : "Accept"}
                              </span>
                            </button>
                            <button
                              type="button"
                              className={styles.secondaryButton}
                              onClick={() =>
                                setConfirmTransferAction({
                                  id: request.id,
                                  type: "DECLINE",
                                })
                              }
                            >
                              <X size={14} />
                              <span>
                                {lang === "vi" ? "Từ chối" : "Decline"}
                              </span>
                            </button>
                          </div>
                        </article>
                      );
                    },
                  )}
                </div>
              )}
              {!transferredShiftsQuery.isLoading &&
                !transferredShiftsQuery.isError &&
                transferredRequestsTotalPages > 1 && (
                  <RequestPagination
                    page={transferredRequestsPage}
                    totalPages={transferredRequestsTotalPages}
                    lang={lang}
                    onPageChange={setTransferredRequestsPage}
                  />
                )}
            </section>

            <section className={styles.panel}>
              <div className={styles.requestHistoryHeader}>
                <h2>
                  {lang === "vi" ? "Lịch sử đơn đã gửi" : "Submitted requests"}
                </h2>
                <span className={styles.requestCount}>
                  {ownShiftRequestsQuery.data?.tongSoPhanTu ??
                    filteredRequests.length}{" "}
                  {lang === "vi" ? "yêu cầu" : "requests"}
                </span>
              </div>

              <div className={styles.requestStatusFilter}>
                <label htmlFor="submitted-request-status">
                  {lang === "vi" ? "Trạng thái" : "Status"}
                </label>
                <select
                  id="submitted-request-status"
                  value={statusFilter}
                  onChange={(event) => {
                    const selectedStatus = REQUEST_STATUS_OPTIONS.find(
                      (option) => option.value === event.target.value,
                    )?.value;
                    setStatusFilter(selectedStatus ?? "ALL");
                    setSubmittedRequestsPage(0);
                  }}
                  className={styles.requestStatusSelect}
                >
                  {REQUEST_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {lang === "vi" ? option.labelVi : option.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              {ownShiftRequestsQuery.isLoading ? (
                <div className={styles.requestState} role="status">
                  <Loader2 size={18} className="animate-spin" />
                  <span>
                    {lang === "vi"
                      ? "Đang tải lịch sử yêu cầu..."
                      : "Loading request history..."}
                  </span>
                </div>
              ) : ownShiftRequestsQuery.isError ? (
                <div className={styles.requestStateError} role="alert">
                  <AlertCircle size={18} />
                  <span>
                    {getApiErrorMessage(
                      ownShiftRequestsQuery.error,
                      lang === "vi"
                        ? "Không thể tải lịch sử yêu cầu."
                        : "Unable to load request history.",
                    )}
                  </span>
                  <button
                    type="button"
                    className={styles.textButton}
                    onClick={() => void ownShiftRequestsQuery.refetch()}
                  >
                    {lang === "vi" ? "Thử lại" : "Retry"}
                  </button>
                </div>
              ) : filteredRequests.length ? (
                  <div className={styles.requestHistoryTableWrapper}>
                    <table className={styles.requestHistoryTable}>
                      <thead>
                        <tr>
                          <th>{lang === "vi" ? "Yêu cầu" : "Request"}</th>
                          <th>{lang === "vi" ? "Ca gốc" : "Original shift"}</th>
                          <th>{lang === "vi" ? "Ca mong muốn" : "Requested shift"}</th>
                          <th>{lang === "vi" ? "Lý do / ghi chú" : "Reason / notes"}</th>
                          <th>{lang === "vi" ? "Trạng thái" : "Status"}</th>
                          <th>{lang === "vi" ? "Thao tác" : "Action"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRequests.map((request) => {
                          const statusConfig =
                            REQUEST_STATUS_CONFIG[request.trangThai];
                          const canWithdraw =
                            request.trangThai === "CHO_DUYET" ||
                            request.trangThai === "CHO_DONG_Y";
                          const firstGroupActionId = request.maNhom
                            ? filteredRequests.find(
                                (candidate) =>
                                  candidate.maNhom === request.maNhom &&
                                  (candidate.trangThai === "CHO_DUYET" ||
                                    candidate.trangThai === "CHO_DONG_Y"),
                              )?.id
                            : undefined;
                          const showWithdrawAction =
                            canWithdraw &&
                            (!request.maNhom ||
                              firstGroupActionId === request.id);

                          return (
                            <tr key={request.id}>
                              <td>
                                <strong>
                                  {request.loaiYeuCau === "DOI_CA"
                                    ? lang === "vi"
                                      ? "Đổi ca"
                                      : "Shift change"
                                    : request.loaiYeuCau === "NHUONG_CA"
                                      ? lang === "vi"
                                        ? "Nhường ca"
                                        : "Transfer shift"
                                      : lang === "vi"
                                        ? "Xin nghỉ"
                                        : "Leave"}
                                </strong>
                                {request.bacSiNhan && (
                                  <span className={styles.requestRecipient}>
                                    {lang === "vi"
                                      ? `Đến BS. ${request.bacSiNhan.hoTen}`
                                      : `To Dr. ${request.bacSiNhan.hoTen}`}
                                  </span>
                                )}
                                <small className={styles.requestDateSent}>
                                  {lang === "vi" ? "Gửi:" : "Sent:"}{" "}
                                  {request.ngayGui.slice(0, 10)}
                                </small>
                              </td>
                              <td>
                                <div className={styles.requestShiftInfo}>
                                  <strong>{request.ca.ngay}</strong>
                                  <span>
                                    {request.ca.gioBatDau.slice(0, 5)} -{" "}
                                    {request.ca.gioKetThuc.slice(0, 5)}
                                  </span>
                                  <span>{request.ca.phongKham.tenPhong}</span>
                                  <small>
                                    {lang === "vi" ? "Đã đặt:" : "Booked:"}{" "}
                                    {request.ca.soLuotDaDat}/
                                    {request.ca.tongSoLuot}
                                  </small>
                                </div>
                              </td>
                              <td>
                                {request.loaiYeuCau === "DOI_CA" &&
                                request.ngayMongMuon ? (
                                  <div className={styles.requestShiftInfo}>
                                    <strong>{request.ngayMongMuon}</strong>
                                    <span>
                                      {request.gioBatDauMongMuon?.slice(0, 5) ??
                                        "—"}{" "}
                                      -{" "}
                                      {request.gioKetThucMongMuon?.slice(0, 5) ??
                                        "—"}
                                    </span>
                                    <span>
                                      {request.phongKhamMongMuon?.tenPhong ??
                                        (lang === "vi"
                                          ? "Phòng hiện tại"
                                          : "Current clinic")}
                                    </span>
                                  </div>
                                ) : (
                                  <span className={styles.requestNoAction}>
                                    —
                                  </span>
                                )}
                              </td>
                              <td>
                                <p className={styles.requestReason}>
                                  {request.lyDo || "—"}
                                </p>
                                {request.ghiChuBacSiNhan && (
                                  <p className={styles.requestNote}>
                                    <strong>
                                      {lang === "vi"
                                        ? "Ghi chú đồng nghiệp:"
                                        : "Colleague note:"}
                                    </strong>{" "}
                                    {request.ghiChuBacSiNhan}
                                  </p>
                                )}
                                {request.ghiChuXuLy && (
                                  <p className={styles.requestNote}>
                                    <strong>
                                      {lang === "vi"
                                        ? "Ghi chú xử lý:"
                                        : "Processing note:"}
                                    </strong>{" "}
                                    {request.ghiChuXuLy}
                                  </p>
                                )}
                              </td>
                              <td>
                                <span className={`${styles.status} ${statusConfig.className}`}>
                                  {lang === "vi" ? statusConfig.labelVi : statusConfig.labelEn}
                                </span>
                                {request.quaHanDuyet && (
                                  <>
                                    <div className="mt-1">
                                      <PastApprovalTag />
                                    </div>
                                    <p className={`${styles.requestNote} text-orange-700`}>
                                      {lang === "vi"
                                        ? "Quản trị viên không thể duyệt nữa, yêu cầu chỉ còn bị từ chối."
                                        : "The admin can no longer approve it; it can only be rejected."}
                                      {showWithdrawAction &&
                                        (lang === "vi"
                                          ? " Bạn có thể rút yêu cầu."
                                          : " You can withdraw it.")}
                                    </p>
                                  </>
                                )}
                              </td>
                              <td>
                                {showWithdrawAction ? (
                                  <button
                                    type="button"
                                    className={styles.secondaryButton}
                                    onClick={() =>
                                      setConfirmWithdrawAction(
                                        request.maNhom
                                          ? {
                                              type: "GROUP",
                                              maNhom: request.maNhom,
                                            }
                                          : {
                                              type: "SINGLE",
                                              id: request.id,
                                            },
                                      )
                                    }
                                  >
                                    {request.maNhom
                                      ? lang === "vi"
                                        ? "Rút nhóm"
                                        : "Withdraw group"
                                      : lang === "vi"
                                        ? "Rút yêu cầu"
                                        : "Withdraw"}
                                  </button>
                                ) : (
                                  <span className={styles.requestNoAction}>—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
              ) : (
                  <p className={styles.emptyNotice}>
                    {lang === "vi"
                      ? "Không có yêu cầu nào phù hợp bộ lọc."
                      : "No shift requests match the selected filter."}
                  </p>
              )}
              {!ownShiftRequestsQuery.isLoading &&
                !ownShiftRequestsQuery.isError &&
                submittedRequestsTotalPages > 1 && (
                  <RequestPagination
                    page={submittedRequestsPage}
                    totalPages={submittedRequestsTotalPages}
                    lang={lang}
                    onPageChange={setSubmittedRequestsPage}
                  />
                )}
            </section>
          </div>

          {/* Right Column (40% - Sticky Form): Đăng ký đổi ca / Xin nghỉ */}
          <div className={styles.stickyFormWrapper}>
            <section className={styles.panel}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "8px",
                }}
              >
                <h2 style={{ margin: 0 }}>
                  {lang === "vi"
                    ? "Đăng ký đổi ca / Xin nghỉ"
                    : "Request shift change / Leave"}
                </h2>
                <div className={styles.segmented}>
                  <button
                    type="button"
                    className={requestMode === "SINGLE" ? styles.selected : ""}
                    onClick={() => setRequestMode("SINGLE")}
                  >
                    {lang === "vi" ? "Đơn lẻ" : "Single shift"}
                  </button>
                  <button
                    type="button"
                    className={requestMode === "MULTI" ? styles.selected : ""}
                    onClick={() => setRequestMode("MULTI")}
                  >
                    {lang === "vi" ? "Nhiều ca" : "Multi"}
                  </button>
                </div>
              </div>

              <p className={styles.readOnlyNote}>
                {lang === "vi"
                  ? "Yêu cầu phải được gửi trước ca trực ít nhất 24 giờ để Quản trị viên kịp phê duyệt."
                  : "Requests must be submitted at least 24 hours in advance for admin approval."}
              </p>

              <form
                className={styles.formGrid}
                onSubmit={(e) => void submitShiftRequest(e)}
              >
                {requestMode === "SINGLE" ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "14px",
                    }}
                  >
                    <label>
                      {lang === "vi" ? "Chọn ca cần đổi/nghỉ" : "Choose shift"}
                      <select
                        name="idLichLamViec"
                        required
                        value={selectedShiftId}
                        aria-invalid={Boolean(formErrors.idLichLamViec)}
                        onChange={(e) => {
                          setSelectedShiftId(
                            e.target.value ? Number(e.target.value) : "",
                          );
                          if (formErrors.idLichLamViec) {
                            setFormErrors((prev) => ({
                              ...prev,
                              idLichLamViec: "",
                            }));
                          }
                        }}
                      >
                        <option value="" disabled>
                          {lang === "vi" ? "-- Chọn ca trực --" : "-- Select shift --"}
                        </option>
                        {shifts
                          .filter((shift) => shift.trangThai === "HOAT_DONG")
                          .map((shift) => {
                            return (
                              <option
                                key={shift.idLichLamViec}
                                value={shift.idLichLamViec}
                              >
                                {shift.ngay} · {shift.gioBatDau.slice(0, 5)}-
                                {shift.gioKetThuc.slice(0, 5)} ·{" "}
                                {shift.phongKham.tenPhong} ·{" "}
                                {lang === "vi" ? "Đã đặt" : "Booked"}{" "}
                                {shift.soLuotDaDat}/{shift.tongSoLuot}
                              </option>
                            );
                          })}
                      </select>
                      {selectedShiftForRequest && (
                        <div className={styles.selectedShiftSummary}>
                          <div>
                            <strong>
                              {selectedShiftForRequest.ngay} ·{" "}
                              {selectedShiftForRequest.gioBatDau.slice(0, 5)} -{" "}
                              {selectedShiftForRequest.gioKetThuc.slice(0, 5)}
                            </strong>
                            <span>
                              {selectedShiftForRequest.phongKham.tenPhong}
                            </span>
                          </div>
                          <span className={styles.shiftBookingCount}>
                            {lang === "vi" ? "Đã đặt" : "Booked"}{" "}
                            {selectedShiftForRequest.soLuotDaDat}/
                            {selectedShiftForRequest.tongSoLuot}
                          </span>
                        </div>
                      )}
                      {formErrors.idLichLamViec && (
                        <p className="text-xs text-rose-600 flex items-center gap-1 mt-1 font-medium">
                          <AlertCircle size={13} className="shrink-0" />
                          <span>{formErrors.idLichLamViec}</span>
                        </p>
                      )}
                    </label>

                    <label>
                      {lang === "vi" ? "Loại yêu cầu" : "Request type"}
                      <select
                        name="loaiYeuCau"
                        value={requestType}
                        onChange={(e) =>
                          setRequestType(
                            e.target.value as
                              | "XIN_NGHI"
                              | "DOI_CA"
                              | "NHUONG_CA",
                          )
                        }
                      >
                        <option value="XIN_NGHI">
                          {lang === "vi" ? "Xin nghỉ ca" : "Leave shift"}
                        </option>
                        <option value="DOI_CA">
                          {lang === "vi"
                            ? "Đổi ca làm việc"
                            : "Change shift"}
                        </option>
                        <option value="NHUONG_CA">
                          {lang === "vi"
                            ? "Nhường ca cho đồng nghiệp"
                            : "Transfer shift to colleague"}
                        </option>
                      </select>
                    </label>

                    {requestType === "DOI_CA" && (
                      <>
                        <label>
                          {lang === "vi" ? "Ngày mong muốn" : "Requested date"}
                          <input
                            name="ngayMongMuon"
                            type="date"
                            required
                            min={minDateStr}
                            max={maxDateStr}
                            defaultValue={minDateStr}
                            aria-invalid={Boolean(formErrors.ngayMongMuon)}
                            onChange={() => {
                              if (formErrors.ngayMongMuon) {
                                setFormErrors((prev) => ({
                                  ...prev,
                                  ngayMongMuon: "",
                                }));
                              }
                            }}
                          />
                          {formErrors.ngayMongMuon && (
                            <p className="text-xs text-rose-600 flex items-center gap-1 mt-1 font-medium">
                              <AlertCircle size={13} className="shrink-0" />
                              <span>{formErrors.ngayMongMuon}</span>
                            </p>
                          )}
                        </label>

                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: "10px",
                          }}
                        >
                          <label>
                            {lang === "vi"
                              ? "Giờ bắt đầu"
                              : "Start time"}
                            <input
                              name="gioBatDauMongMuon"
                              type="time"
                              required
                              defaultValue="08:00"
                              aria-invalid={Boolean(formErrors.gioBatDauMongMuon)}
                              onChange={() => {
                                if (formErrors.gioBatDauMongMuon) {
                                  setFormErrors((prev) => ({
                                    ...prev,
                                    gioBatDauMongMuon: "",
                                  }));
                                }
                              }}
                            />
                            {formErrors.gioBatDauMongMuon && (
                              <p className="text-xs text-rose-600 flex items-center gap-1 mt-1 font-medium">
                                <AlertCircle size={13} className="shrink-0" />
                                <span>{formErrors.gioBatDauMongMuon}</span>
                              </p>
                            )}
                          </label>
                          <label>
                            {lang === "vi"
                              ? "Giờ kết thúc"
                              : "End time"}
                            <input
                              name="gioKetThucMongMuon"
                              type="time"
                              required
                              defaultValue="11:30"
                              aria-invalid={Boolean(
                                formErrors.gioKetThucMongMuon,
                              )}
                              onChange={() => {
                                if (formErrors.gioKetThucMongMuon) {
                                  setFormErrors((prev) => ({
                                    ...prev,
                                    gioKetThucMongMuon: "",
                                  }));
                                }
                              }}
                            />
                            {formErrors.gioKetThucMongMuon && (
                              <p className="text-xs text-rose-600 flex items-center gap-1 mt-1 font-medium">
                                <AlertCircle size={13} className="shrink-0" />
                                <span>{formErrors.gioKetThucMongMuon}</span>
                              </p>
                            )}
                          </label>
                        </div>

                        <label>
                          {lang === "vi"
                            ? "Mã phòng mong muốn (tùy chọn)"
                            : "Requested clinic ID (optional)"}
                          <input
                            name="idPhongKhamMongMuon"
                            type="number"
                            min={1}
                            placeholder={
                              lang === "vi"
                                ? "Giữ phòng hiện tại"
                                : "Keep current room"
                            }
                          />
                        </label>
                      </>
                    )}

                    {requestType === "NHUONG_CA" && (
                      <div className={styles.fullWidth}><label>
                        {lang === "vi"
                          ? "Bác sĩ nhận nhường ca (bắt buộc)"
                          : "Recipient colleague (required)"}
                        <select
                          name="idBacSiNhan"
                          required
                          disabled={
                            doctorProfileQuery.isLoading ||
                            doctorProfileQuery.isError ||
                            doctorsQuery.isLoading ||
                            doctorsQuery.isError ||
                            doctors.length === 0
                          }
                          value={selectedColleagueId}
                          aria-invalid={Boolean(formErrors.idBacSiNhan)}
                          onChange={(e) => {
                            setSelectedColleagueId(
                              e.target.value ? Number(e.target.value) : "",
                            );
                            if (formErrors.idBacSiNhan) {
                              setFormErrors((prev) => ({
                                ...prev,
                                idBacSiNhan: "",
                              }));
                            }
                          }}
                        >
                          <option value="">
                            {colleagueSelectionPlaceholder}
                          </option>
                          {doctors.map((doc) => (
                            <option key={doc.id} value={doc.id}>
                              {doc.hoTen} · {doc.tenChuyenKhoa}
                            </option>
                          ))}
                        </select>
                      </label>
                      {(doctorProfileQuery.isError ||
                        doctorsQuery.isError) && (
                        <div
                          className={styles.requestStateError}
                          role="alert"
                        >
                          <span>
                            {getApiErrorMessage(
                              doctorProfileQuery.isError
                                ? doctorProfileQuery.error
                                : doctorsQuery.error,
                              lang === "vi"
                                ? "Không thể tải danh sách bác sĩ cùng chuyên khoa."
                                : "Unable to load doctors in your specialty.",
                            )}
                          </span>
                          <button
                            type="button"
                            className={styles.textButton}
                            onClick={() =>
                              void (doctorProfileQuery.isError
                                ? doctorProfileQuery.refetch()
                                : doctorsQuery.refetch())
                            }
                          >
                            {lang === "vi" ? "Thử lại" : "Retry"}
                          </button>
                        </div>
                      )}
                      {formErrors.idBacSiNhan && (
                      <p className="text-xs text-rose-600 flex items-center gap-1 mt-1 font-medium">
                          <AlertCircle size={13} className="shrink-0" />
                          <span>{formErrors.idBacSiNhan}</span>
                        </p>
                      )}
                      </div>
                    )}

                    <label>
                      {lang === "vi" ? "Lý do (bắt buộc)" : "Reason (required)"}
                      <textarea
                        name="reason"
                        rows={3}
                        required
                        maxLength={1000}
                        aria-invalid={Boolean(formErrors.reason)}
                        placeholder={
                          lang === "vi"
                            ? "Nhập lý do chi tiết..."
                            : "Enter reason..."
                        }
                        onChange={() => {
                          if (formErrors.reason) {
                            setFormErrors((prev) => ({ ...prev, reason: "" }));
                          }
                        }}
                      />
                      {formErrors.reason && (
                        <p className="text-xs text-rose-600 flex items-center gap-1 mt-1 font-medium">
                          <AlertCircle size={13} className="shrink-0" />
                          <span>{formErrors.reason}</span>
                        </p>
                      )}
                    </label>

                    <button
                      type="submit"
                      disabled={isSubmittingRequest}
                      className={styles.primaryButton}
                    >
                      {isSubmittingRequest ? (
                        <>
                          <Loader2
                            size={14}
                            className="animate-spin inline mr-1"
                          />
                          <span>
                            {lang === "vi" ? "Đang gửi..." : "Sending..."}
                          </span>
                        </>
                      ) : (
                        <span>
                          {lang === "vi" ? "Gửi yêu cầu" : "Submit request"}
                        </span>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className={`${styles.formGrid} ${styles.fullWidth}`}>
                    <div>
                      <div className={styles.shiftSelectionHeader}>
                        <strong>
                          {lang === "vi"
                            ? "Chọn ca xin nghỉ"
                            : "Select shifts for leave"}
                        </strong>
                        <span>
                          {selectedMultiShifts.length}/50{" "}
                          {lang === "vi" ? "ca đã chọn" : "selected"}
                        </span>
                      </div>
                      <div className={styles.shiftSelectionList}>
                        {shifts
                          .filter((shift) => shift.trangThai === "HOAT_DONG")
                          .map((shift) => {
                            const sid = shift.idLichLamViec;
                            const isChecked = selectedMultiShifts.includes(sid);
                            return (
                              <label
                                key={sid}
                                className={`${styles.shiftSelectionCard} ${
                                  isChecked
                                    ? styles.shiftSelectionCardSelected
                                    : ""
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      if (selectedMultiShifts.length >= 50) {
                                        setFormErrors((prev) => ({
                                          ...prev,
                                          multiShifts:
                                            lang === "vi"
                                              ? "Mỗi lần chỉ có thể chọn tối đa 50 ca."
                                              : "You can select up to 50 shifts at a time.",
                                        }));
                                        return;
                                      }
                                      setSelectedMultiShifts((prev) =>
                                        prev.includes(sid)
                                          ? prev
                                          : [...prev, sid],
                                      );
                                    } else {
                                      setSelectedMultiShifts((prev) =>
                                        prev.filter((id) => id !== sid),
                                      );
                                    }
                                    if (formErrors.multiShifts) {
                                      setFormErrors((prev) => ({
                                        ...prev,
                                        multiShifts: "",
                                      }));
                                    }
                                  }}
                                />
                                <span className={styles.shiftSelectionDetails}>
                                  <strong>
                                    {shift.ngay} · {shift.gioBatDau.slice(0, 5)}{" "}
                                    - {shift.gioKetThuc.slice(0, 5)}
                                  </strong>
                                  <span>{shift.phongKham.tenPhong}</span>
                                  <span className={styles.shiftBookingCount}>
                                    {lang === "vi" ? "Đã đặt" : "Booked"}{" "}
                                    {shift.soLuotDaDat}/{shift.tongSoLuot}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        {shifts.filter(
                          (shift) => shift.trangThai === "HOAT_DONG",
                        ).length === 0 && (
                          <p className={styles.emptyNotice}>
                            {lang === "vi"
                              ? "Không có ca đang hoạt động để chọn."
                              : "No active shifts are available to select."}
                          </p>
                        )}
                      </div>
                      {formErrors.multiShifts && (
                        <p className="text-xs text-rose-600 flex items-center gap-1 mt-2 font-medium">
                          <AlertCircle size={13} className="shrink-0" />
                          <span>{formErrors.multiShifts}</span>
                        </p>
                      )}
                    </div>

                    <label>
                      <span className={styles.formLabel}>
                        {lang === "vi"
                          ? "Lý do xin nghỉ nhiều ca (bắt buộc):"
                          : "Reason for multi-shift leave (required):"}
                      </span>
                      <textarea
                        name="reason"
                        rows={3}
                        required
                        maxLength={1000}
                        aria-invalid={Boolean(formErrors.reason)}
                        placeholder={
                          lang === "vi"
                            ? "Nhập lý do xin nghỉ chuỗi ca làm việc..."
                            : "Enter reason for taking leave across multiple shifts..."
                        }
                        onChange={() => {
                          if (formErrors.reason) {
                            setFormErrors((prev) => ({ ...prev, reason: "" }));
                          }
                        }}
                      />
                      {formErrors.reason && (
                        <p className="text-xs text-rose-600 flex items-center gap-1 mt-1 font-medium">
                          <AlertCircle size={13} className="shrink-0" />
                          <span>{formErrors.reason}</span>
                        </p>
                      )}
                    </label>

                    <button
                      type="submit"
                      disabled={
                        isSubmittingRequest || selectedMultiShifts.length === 0
                      }
                      className={styles.primaryButton}
                      style={{ width: "fit-content" }}
                    >
                      {isSubmittingRequest ? (
                        <>
                          <Loader2
                            size={14}
                            className="animate-spin inline mr-1"
                          />
                          <span>
                            {lang === "vi" ? "Đang gửi..." : "Sending..."}
                          </span>
                        </>
                      ) : (
                        <span>
                          {lang === "vi"
                            ? `Gửi yêu cầu nghỉ (${selectedMultiShifts.length} ca)`
                            : `Submit leave request (${selectedMultiShifts.length} shifts)`}
                        </span>
                      )}
                    </button>
                  </div>
                )}
              </form>
            </section>
          </div>
        </div>
      )}

      {/* Drawer: Chi tiết ca trực & danh sách bệnh nhân */}
      {selectedShiftForDrawer && (
        <div
          className={styles.drawerBackdrop}
          onClick={() => setSelectedShiftForDrawer(null)}
        >
          <div
            className={styles.drawerContent}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Chi tiết ca trực"
          >
            <div className={styles.drawerHeader}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Calendar size={18} className="text-teal-600" />
                <h3 className={styles.drawerTitle}>
                  {lang === "vi" ? "Chi tiết ca trực" : "Shift Details"}
                </h3>
              </div>
              <button
                type="button"
                className={styles.drawerCloseBtn}
                onClick={() => setSelectedShiftForDrawer(null)}
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.drawerBody}>
              {/* Shift info summary */}
              <div
                style={{
                  padding: "14px",
                  borderRadius: "8px",
                  background:
                    getShiftPeriod(selectedShiftForDrawer.gioBatDau) ===
                    "MORNING"
                      ? "#f0fdfa"
                      : "#fffbeb",
                  border: `1px solid ${
                    getShiftPeriod(selectedShiftForDrawer.gioBatDau) ===
                    "MORNING"
                      ? "#ccfbf1"
                      : "#fef3c7"
                  }`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                  }}
                >
                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: "15px",
                      color: "#0f172a",
                    }}
                  >
                    {selectedShiftForDrawer.ngay}
                  </span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 600,
                      padding: "2px 8px",
                      borderRadius: "6px",
                      background:
                        getShiftPeriod(selectedShiftForDrawer.gioBatDau) ===
                        "MORNING"
                          ? "#0d9488"
                          : "#f59e0b",
                      color: "#ffffff",
                    }}
                  >
                    {getShiftPeriod(selectedShiftForDrawer.gioBatDau) ===
                    "MORNING"
                      ? lang === "vi"
                        ? "Ca sáng"
                        : "Morning"
                      : getShiftPeriod(selectedShiftForDrawer.gioBatDau) ===
                          "AFTERNOON"
                        ? lang === "vi"
                          ? "Ca chiều"
                          : "Afternoon"
                        : lang === "vi"
                          ? "Ca tối"
                          : "Evening"}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                    fontSize: "13px",
                    color: "#334155",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Clock3 size={14} className="text-slate-500" />
                    <span>
                      {selectedShiftForDrawer.gioBatDau.slice(0, 5)} -{" "}
                      {selectedShiftForDrawer.gioKetThuc.slice(0, 5)}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Building size={14} className="text-slate-500" />
                    <span>
                      {selectedShiftForDrawer.phongKham.tenPhong}
                    </span>
                  </div>
                </div>

                {/* Booking progress */}
                <div style={{ marginTop: "12px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                      fontWeight: 600,
                      marginBottom: "4px",
                    }}
                  >
                    <span>
                      {lang === "vi" ? "Tỷ lệ đặt lịch:" : "Booking progress:"}
                    </span>
                    <span>
                      {selectedShiftForDrawer.soLuotDaDat}{" "}
                      /{" "}
                      {selectedShiftForDrawer.tongSoLuot}{" "}
                      {lang === "vi" ? "bệnh nhân" : "patients"}
                    </span>
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: "6px",
                      background: "rgba(0,0,0,0.08)",
                      borderRadius: "3px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        background: "#0d9488",
                        width: `${
                          selectedShiftForDrawer.tongSoLuot > 0
                            ? Math.min(
                                100,
                                Math.round(
                                  (selectedShiftForDrawer.soLuotDaDat /
                                    selectedShiftForDrawer.tongSoLuot) *
                                    100,
                                ),
                              )
                            : 0
                        }%`,
                        borderRadius: "3px",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Booked Patients list */}
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    marginBottom: "10px",
                  }}
                >
                  <Users size={16} className="text-slate-600" />
                  <h4
                    style={{
                      fontSize: "14px",
                      fontWeight: 700,
                      margin: 0,
                      color: "#1e293b",
                    }}
                  >
                    {lang === "vi"
                      ? "Danh sách bệnh nhân đã đặt"
                      : "Booked Patients"}
                  </h4>
                </div>

                {calendarAppointments.filter(
                  (a) => a.ngay === selectedShiftForDrawer.ngay,
                ).length > 0 ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    {calendarAppointments
                      .filter((a) => a.ngay === selectedShiftForDrawer.ngay)
                      .map((appointment) => (
                        <div
                          key={appointment.maPhieuKham}
                          style={{
                            padding: "10px 12px",
                            border: "1px solid #e2e8f0",
                            borderRadius: "6px",
                            background: "#ffffff",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: "13px",
                                color: "#0f172a",
                              }}
                            >
                              {appointment.hoTenBenhNhan}
                            </div>
                            <div
                              style={{
                                fontSize: "12px",
                                color: "#64748b",
                                marginTop: "2px",
                              }}
                            >
                              {lang === "vi" ? "Giờ khám:" : "Time:"}{" "}
                              {appointment.gioKhamDuKien} ·{" "}
                              {appointment.maPhieuKham}
                            </div>
                          </div>
                          {appointment.soThuTu && (
                            <span
                              style={{
                                fontSize: "12px",
                                fontWeight: 700,
                                background: "#f1f5f9",
                                color: "#334155",
                                padding: "3px 8px",
                                borderRadius: "4px",
                              }}
                            >
                              STT {appointment.soThuTu}
                            </span>
                          )}
                        </div>
                      ))}
                  </div>
                ) : (
                  <p
                    style={{
                      fontSize: "13px",
                      color: "#94a3b8",
                      textAlign: "center",
                      padding: "24px 0",
                      background: "#f8fafc",
                      borderRadius: "6px",
                      border: "1px dashed #cbd5e1",
                    }}
                  >
                    {lang === "vi"
                      ? "Chưa có bệnh nhân nào đặt trước trong ca này."
                      : "No patients have booked this shift yet."}
                  </p>
                )}
              </div>
            </div>

            <div className={styles.drawerFooter}>
              <button
                type="button"
                className={styles.secondaryButton}
                style={{ flex: 1 }}
                onClick={() => {
                  const sid = selectedShiftForDrawer.idLichLamViec;
                  setSelectedShiftForDrawer(null);
                  if (viewMode === "shift-requests") {
                    setSelectedShiftId(sid);
                  } else {
                    navigate(`/doctor/shift-requests?shiftId=${sid}`);
                  }
                }}
              >
                {lang === "vi" ? "Yêu cầu đổi/nghỉ ca" : "Request shift change"}
              </button>

              {isToday(new Date(selectedShiftForDrawer.ngay)) && (
                <button
                  type="button"
                  className={styles.primaryButton}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                  onClick={() => {
                    setSelectedShiftForDrawer(null);
                    navigate("/doctor/consultation");
                  }}
                >
                  <ExternalLink size={14} />
                  <span>
                    {lang === "vi" ? "Đến phòng khám" : "Go to Clinic"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog for Withdrawing Request */}
      <ConfirmDialog
        isOpen={confirmWithdrawAction !== null}
        title={
          confirmWithdrawAction?.type === "GROUP"
            ? lang === "vi"
              ? "Xác nhận rút nhóm yêu cầu"
              : "Confirm withdraw request group"
            : lang === "vi"
              ? "Xác nhận rút yêu cầu đổi lịch"
              : "Confirm withdraw request"
        }
        message={
          confirmWithdrawAction?.type === "GROUP"
            ? lang === "vi"
              ? "Bạn có chắc chắn muốn rút tất cả yêu cầu xin nghỉ trong nhóm này không?"
              : "Are you sure you want to withdraw all leave requests in this group?"
            : lang === "vi"
              ? "Bạn có chắc chắn muốn rút lại yêu cầu đổi ca / xin nghỉ này? Hành động này sẽ hủy yêu cầu đang chờ phê duyệt."
              : "Are you sure you want to withdraw this request? This action will cancel your pending submission."
        }
        confirmLabel={
          confirmWithdrawAction?.type === "GROUP"
            ? lang === "vi"
              ? "Rút nhóm"
              : "Withdraw group"
            : lang === "vi"
              ? "Rút yêu cầu"
              : "Withdraw"
        }
        cancelLabel={lang === "vi" ? "Hủy" : "Cancel"}
        variant="danger"
        isLoading={isWithdrawing}
        onConfirm={() => void executeWithdraw()}
        onCancel={() => setConfirmWithdrawAction(null)}
      />

      {/* Confirm Dialog for Transferred Shift (Accept / Decline) */}
      <ConfirmDialog
        isOpen={confirmTransferAction !== null}
        title={
          confirmTransferAction?.type === "ACCEPT"
            ? lang === "vi"
              ? "Xác nhận nhận ca nhường"
              : "Confirm accept shift"
            : lang === "vi"
              ? "Xác nhận từ chối ca nhường"
              : "Confirm decline shift"
        }
        message={
          confirmTransferAction?.type === "ACCEPT"
            ? lang === "vi"
              ? "Bạn có chắc chắn muốn nhận ca trực này từ đồng nghiệp và được xếp lịch trực thay thế?"
              : "Are you sure you want to accept this shift transferred from your colleague?"
            : lang === "vi"
              ? "Bạn có chắc chắn muốn từ chối nhận ca trực này?"
              : "Are you sure you want to decline this transferred shift?"
        }
        confirmLabel={
          confirmTransferAction?.type === "ACCEPT"
            ? lang === "vi"
              ? "Đồng ý nhận"
              : "Accept"
            : lang === "vi"
              ? "Từ chối"
              : "Decline"
        }
        cancelLabel={lang === "vi" ? "Hủy" : "Cancel"}
        variant={
          confirmTransferAction?.type === "ACCEPT" ? "primary" : "danger"
        }
        isLoading={isProcessingTransfer}
        onConfirm={() => void handleProcessTransfer()}
        onCancel={() => setConfirmTransferAction(null)}
      />
    </section>
  );
}
