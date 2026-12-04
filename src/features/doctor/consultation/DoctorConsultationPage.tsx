import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Stethoscope, X } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { notifyAuth } from "@/utils/authNotification";
import { consultationService } from "@/services/consultationService";
import { patientBookingService, doctorBookingService } from "@/services/booking";
import { useConsultation } from "@/hooks/useConsultation";
import type { LichHenTrongNgayItem } from "@/types/consultation.type";
import { ConsultationLookupCard } from "./components/ConsultationLookupCard";
import { TodayPatientsTable } from "./components/TodayPatientsTable";
import type { QueueAction } from "./components/PatientQueueActions";
import { isInTodayQueue } from "./appointmentStatus";
import styles from "../DoctorWorkspace.module.css";

export function DoctorConsultationPage() {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isCallingNext, setIsCallingNext] = useState(false);
  const [busyAction, setBusyAction] = useState<{
    id: number;
    action: QueueAction;
  } | null>(null);

  // Parse URL search params
  const paramId = searchParams.get("id");
  const paramMa = searchParams.get("ma") || searchParams.get("search");
  const paramNgay = searchParams.get("ngay");
  const paramIdLichLamViec = searchParams.get("idLichLamViec");

  const {
    filters,
    setFilters,
    dailyPatients,
    isLoadingDailyPatients,
  } = useConsultation();

  // Fetch queue and shifts of the selected date
  const { data: hangDoiResponse } = useQuery({
    queryKey: ["booking", "doctor-hang-doi", filters.ngay],
    queryFn: () => doctorBookingService.getHangDoi(filters.ngay),
    refetchInterval: 15000,
  });

  const shifts = hangDoiResponse?.duLieu?.cacCa ?? [];

  // Search by code or QR and redirect to dedicated examine page
  const handleSearchCode = async (code: string): Promise<boolean> => {
    let cleanCode = code.trim();
    if (!cleanCode) return false;

    // Chuẩn hóa nếu quét được URL phiếu khám
    if (cleanCode.includes("/phieu-kham/")) {
      cleanCode = cleanCode.split("/phieu-kham/").pop()?.split(/[?#]/)[0] || cleanCode;
    } else if (cleanCode.includes("ticket=")) {
      cleanCode = new URLSearchParams(cleanCode.split("?")[1] || "").get("ticket") || cleanCode;
    }

    setIsSearching(true);
    setSearchError(null);
    try {
      // 1. Thử tra cứu hồ sơ trong ca của bác sĩ
      const res = await consultationService.traCuuHoSoKham(cleanCode);
      if (res?.thanhCong && res?.duLieu?.lichHen?.id) {
        navigate(`/doctor/consultation/${res.duLieu.lichHen.id}`);
        return true;
      }
      throw new Error(res?.thongDiep || "Không tìm thấy hồ sơ trong ca trực");
    } catch (primaryErr: unknown) {
      // 2. Mở rộng cho phép quét mã QR của mọi hồ sơ (kể cả không thuộc ca trực bác sĩ)
      try {
        const fallbackRes = await patientBookingService.traCuuPhieuKham(cleanCode);
        if (fallbackRes?.thanhCong && fallbackRes?.duLieu) {
          const ticket = fallbackRes.duLieu;
          const assignedDoctor = ticket.bacSi?.hoTen;
          notifyAuth(
            "info",
            lang === "vi" ? "Cảnh báo phân công" : "Assignment Warning",
            lang === "vi"
              ? `Hồ sơ này không thuộc lịch phân công của bạn (BS phụ trách: ${assignedDoctor || "Khác"}).`
              : `This record is assigned to ${assignedDoctor || "another doctor"} and is not available in your consultation route.`,
          );
          setSearchError(
            lang === "vi"
              ? "Hồ sơ không thuộc ca khám của bác sĩ đang đăng nhập."
              : "This record is not assigned to the currently logged-in doctor.",
          );
          return false;
        }
      } catch (_fallbackErr) {
        // Cả 2 đều thất bại
      }

      const msg =
        (primaryErr as { response?: { data?: { thongDiep?: string } } }).response?.data
          ?.thongDiep ||
        (primaryErr instanceof Error ? primaryErr.message : "Không tìm thấy hồ sơ khám");
      setSearchError(msg);
      notifyAuth("error", lang === "vi" ? "Lỗi tra cứu" : "Lookup error", msg);
      return false;
    } finally {
      setIsSearching(false);
    }
  };

  // Redirect if URL search params contain specific ID or lookup code
  useEffect(() => {
    if (paramId && /^\d+$/.test(paramId)) {
      navigate(`/doctor/consultation/${paramId}`, { replace: true });
    } else if (paramMa) {
      void handleSearchCode(paramMa);
    }
  }, [paramId, paramMa]);

  // Apply URL filters if provided
  useEffect(() => {
    if (paramNgay || paramIdLichLamViec) {
      setFilters((prev) => ({
        ...prev,
        ngay: paramNgay || prev.ngay,
        idLichLamViec: paramIdLichLamViec
          ? Number(paramIdLichLamViec)
          : prev.idLichLamViec,
      }));
    }
  }, [paramNgay, paramIdLichLamViec, setFilters]);

  const handleSelectPatient = (id: number) => {
    navigate(`/doctor/consultation/${id}`);
  };

  const invalidateQueue = () => {
    void queryClient.invalidateQueries({
      queryKey: ["consultation", "daily-patients"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["booking", "doctor-hang-doi"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["booking", "doctor-sidebar-hang-doi"],
    });
  };

  // "Khám bệnh": a confirmed patient of today is called in (DANG_KHAM) before the exam page opens
  const handleExaminePatient = async (p: LichHenTrongNgayItem) => {
    if (!isInTodayQueue(p)) {
      navigate(`/doctor/consultation/${p.id}`);
      return;
    }

    try {
      setBusyAction({ id: p.id, action: "examine" });
      await doctorBookingService.goiKham(p.id);
      invalidateQueue();
      navigate(`/doctor/consultation/${p.id}`);
    } catch (err: unknown) {
      notifyAuth(
        "error",
        lang === "vi" ? "Lỗi gọi khám" : "Call error",
        (err as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep ||
          (lang === "vi"
            ? "Không gọi được bệnh nhân vào khám"
            : "Could not call the patient in"),
      );
    } finally {
      setBusyAction(null);
    }
  };

  // "Vắng mặt" / "Đưa lại hàng đợi": change a today patient's queue status, then refresh the list and queue
  const runQueueAction = async (
    p: LichHenTrongNgayItem,
    action: QueueAction,
    call: () => Promise<unknown>,
    successVi: string,
    successEn: string,
  ) => {
    try {
      setBusyAction({ id: p.id, action });
      await call();
      invalidateQueue();
      notifyAuth(
        "success",
        lang === "vi" ? successVi : successEn,
        p.benhNhan.hoTen,
      );
    } catch (err: unknown) {
      notifyAuth(
        "error",
        lang === "vi" ? "Lỗi cập nhật hàng đợi" : "Queue update error",
        (err as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep ||
          (lang === "vi"
            ? "Không cập nhật được hàng đợi"
            : "Could not update the queue"),
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleMarkAbsent = (p: LichHenTrongNgayItem) =>
    runQueueAction(
      p,
      "absent",
      () => doctorBookingService.danhDauVangMat(p.id),
      "Đã đánh dấu vắng mặt",
      "Marked absent",
    );

  const handleRequeue = (p: LichHenTrongNgayItem) =>
    runQueueAction(
      p,
      "requeue",
      () => doctorBookingService.xepLaiHangDoi(p.id),
      "Đã đưa lại hàng đợi",
      "Returned to queue",
    );

  const handleCallNext = async () => {
    const shiftId =
      filters.idLichLamViec ??
      hangDoiResponse?.duLieu?.idCaHienTai ??
      shifts[0]?.idLichLamViec;

    if (!shiftId) {
      notifyAuth(
        "info",
        lang === "vi" ? "Chưa chọn ca trực" : "No shift selected",
        lang === "vi"
          ? "Vui lòng chọn một ca trực cụ thể trong bộ lọc để gọi bệnh nhân."
          : "Please select a specific shift to call next patient.",
      );
      return;
    }

    try {
      setIsCallingNext(true);
      const res = await doctorBookingService.goiTiepHangDoi(shiftId);
      if (res?.thanhCong) {
        notifyAuth(
          "success",
          lang === "vi" ? "Đã gọi bệnh nhân tiếp theo" : "Called next patient",
          res.thongDiep,
        );
        await queryClient.invalidateQueries({
          queryKey: ["consultation", "daily-patients"],
        });
        await queryClient.invalidateQueries({
          queryKey: ["booking", "doctor-hang-doi"],
        });
        await queryClient.invalidateQueries({
          queryKey: ["booking", "doctor-sidebar-hang-doi"],
        });
      }
    } catch (err: unknown) {
      notifyAuth(
        "error",
        lang === "vi" ? "Lỗi gọi khám" : "Call error",
        (err as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep || "Could not call next patient",
      );
    } finally {
      setIsCallingNext(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200/80 px-6 py-4 mb-5 shadow-xs">
        <div className="max-w-7xl mx-auto">
          <div className={styles.pageHeading}>
            <div>
              <h1 className="flex items-center gap-2.5">
                <Stethoscope className="w-6 h-6 text-teal-600 shrink-0" />
                {lang === "vi" ? "Khám bệnh" : "Clinical Consultation"}
              </h1>
              <p>
                {lang === "vi"
                  ? "Điều phối hàng đợi, gọi bệnh nhân vào khám và mở nhanh hồ sơ bệnh án."
                  : "Coordinate queue, call patients into consultation, and examine records."}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Error banner if search fails */}
        {searchError && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center justify-between shadow-xs">
            <span>{searchError}</span>
            <button
              type="button"
              onClick={() => setSearchError(null)}
              className="text-rose-500 hover:text-rose-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 1. Thanh công cụ mở nhanh hồ sơ khám (Compact Toolbar) */}
        <ConsultationLookupCard
          onSearch={handleSearchCode}
          isLoading={isSearching}
        />

        {/* 2. Danh sách bệnh nhân trong ngày (Queue Table với tabs và dropdown ca) */}
        <TodayPatientsTable
          patients={dailyPatients}
          isLoading={isLoadingDailyPatients}
          filters={filters}
          onFilterChange={setFilters}
          onSelectPatient={handleSelectPatient}
          onExaminePatient={handleExaminePatient}
          onMarkAbsent={handleMarkAbsent}
          onRequeue={handleRequeue}
          busyAction={busyAction}
          shifts={shifts}
          onCallNext={handleCallNext}
          isCallingNext={isCallingNext}
        />
      </div>
    </div>
  );
}
