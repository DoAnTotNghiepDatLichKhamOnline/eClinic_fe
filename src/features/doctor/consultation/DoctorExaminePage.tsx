import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  FileText,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { notifyAuth } from "@/utils/authNotification";
import { useConsultation } from "@/hooks/useConsultation";
import { PatientRecordBanner } from "./components/PatientRecordBanner";
import { PatientIdentityCard } from "./components/PatientIdentityCard";
import { ClinicalExamForm } from "./components/ClinicalExamForm";
import { useExamDraftQuery } from "./hooks/useExamDraft";
import { MedicalRecordHistoryModal } from "./components/MedicalRecordHistoryModal";

interface DoctorExaminePageProps {
  appointmentId?: number;
}

export function DoctorExaminePage({
  appointmentId: propAppointmentId,
}: DoctorExaminePageProps) {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const params = useParams<{ appointmentId?: string }>();

  const rawId =
    propAppointmentId ??
    (params.appointmentId ? Number(params.appointmentId) : undefined);
  const isValidId =
    typeof rawId === "number" && !Number.isNaN(rawId) && rawId > 0;

  const {
    hoSoKham,
    isLoadingHoSo,
    hoSoError,
    moHoSoTheoId,
    updatePatient,
    isUpdatingPatient,
    markVerified,
    isMarkingVerified,
    saveExamResult,
    isSavingExamResult,
    selectedHistoryId,
    setSelectedHistoryId,
    lichSuSua,
    isLoadingLichSuSua,
  } = useConsultation();

  // Bản nháp trên máy chủ tải song song với hồ sơ khám; form chỉ mở khi đã có cả hai
  const draftQuery = useExamDraftQuery(rawId ?? 0, isValidId);

  // Load record by ID on mount or when rawId changes
  useEffect(() => {
    if (isValidId) {
      moHoSoTheoId(rawId);
    }
  }, [isValidId, rawId, moHoSoTheoId]);

  const handleBackToList = () => {
    navigate("/doctor/consultation");
  };

  const handleExamSuccess = () => {
    notifyAuth(
      "success",
      lang === "vi" ? "Hoàn thành ca khám" : "Consultation completed",
      lang === "vi"
        ? "Đã lưu kết quả khám bệnh thành công. Đang quay lại danh sách bệnh nhân."
        : "Consultation result saved. Returning to patient queue.",
    );
    navigate("/doctor/consultation");
  };

  // Invalid ID state
  if (!isValidId) {
    return (
      <div className="min-h-screen bg-slate-50/70 p-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 p-6 text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-800 mb-1">
            {lang === "vi"
              ? "Mã lượt khám không hợp lệ"
              : "Invalid Appointment ID"}
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            {lang === "vi"
              ? "Không tìm thấy thông tin lượt khám tương ứng với đường dẫn này."
              : "No valid appointment found for the provided route."}
          </p>
          <button
            type="button"
            onClick={handleBackToList}
            className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg transition shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            {lang === "vi"
              ? "Quay lại danh sách bệnh nhân"
              : "Back to patient list"}
          </button>
        </div>
      </div>
    );
  }

  // Loading state (sau nhánh ID không hợp lệ: query bị tắt vẫn ở trạng thái pending)
  if ((isLoadingHoSo && !hoSoKham) || draftQuery.isPending) {
    return (
      <div className="min-h-screen bg-slate-50/70 p-6 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-teal-600 animate-spin mx-auto mb-3" />
          <p className="text-xs font-semibold text-slate-600">
            {lang === "vi"
              ? "Đang mở hồ sơ bệnh án EMR..."
              : "Loading patient EMR record..."}
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (hoSoError && !hoSoKham) {
    return (
      <div className="min-h-screen bg-slate-50/70 p-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 p-6 text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-800 mb-1">
            {lang === "vi"
              ? "Không thể tải hồ sơ khám"
              : "Could not load record"}
          </h2>
          <p className="text-xs text-rose-700 font-medium mb-5">{hoSoError}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleBackToList}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition"
            >
              <ArrowLeft className="w-4 h-4" />
              {lang === "vi" ? "Quay lại" : "Back"}
            </button>
            <button
              type="button"
              onClick={() => moHoSoTheoId(rawId)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg transition shadow-xs"
            >
              {lang === "vi" ? "Thử lại" : "Retry"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!hoSoKham) return null;

  const { lichHen, hoSoBenhNhan, ketQua } = hoSoKham;

  return (
    <div className="min-h-screen bg-slate-50/60 pb-44 sm:pb-28">
      {/* 1. Sticky Breadcrumb Navigation Bar */}
      <div className="z-30 md:sticky md:top-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-6 py-3.5 shadow-xs">
        <div className="max-w-[1536px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={handleBackToList}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-teal-700 bg-slate-100 hover:bg-teal-50 rounded-lg transition border border-slate-200"
              title={lang === "vi" ? "Quay lại danh sách chờ" : "Back to queue"}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {lang === "vi" ? "← Quay lại danh sách" : "← Back to Queue"}
            </button>
            <div className="h-4 w-px bg-slate-200 hidden sm:block" />
            <nav className="flex min-w-0 items-center gap-2 text-xs text-slate-500 font-medium">
              <button
                type="button"
                onClick={handleBackToList}
                className="hidden sm:inline hover:text-teal-600 transition"
              >
                {lang === "vi" ? "Tiếp nhận & khám bệnh" : "Consultation"}
              </button>
              <span className="hidden sm:inline">/</span>
              <span className="truncate font-bold text-slate-800">
                #{lichHen.soThuTu} · {hoSoBenhNhan.hoTen}
              </span>
            </nav>
          </div>

          {/* Quick patient status info badge */}
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-mono font-bold">
              <FileText className="w-3.5 h-3.5 text-teal-600" />
              {lichHen.maTraCuu}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              {lichHen.gioKhamDuKien?.slice(11, 16) || lichHen.gioKhamDuKien}
            </span>
            {lichHen.doiChieu?.canDoiChieu ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                <AlertCircle className="w-3 h-3 text-amber-600" />
                {lang === "vi" ? "Cần đối chiếu" : "Verify ID"}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                {lang === "vi" ? "Hồ sơ khớp" : "Profile Matched"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Main area: record banner (tiền sử, chẩn đoán lặp lại, nút xem hồ sơ), identity card & exam form */}
      <div className="max-w-[1536px] mx-auto px-0 sm:px-6 pt-5 space-y-6">
        <PatientRecordBanner
          hoSoKham={hoSoKham}
          onOpenHistory={(id) => setSelectedHistoryId(id)}
        />

        {/* Block A: Đối chiếu giấy tờ tùy thân & cập nhật hành chính */}
        <PatientIdentityCard
          hoSoKham={hoSoKham}
          onUpdatePatient={updatePatient}
          onMarkVerified={markVerified}
          isUpdating={isUpdatingPatient}
          isMarkingVerified={isMarkingVerified}
        />

        {draftQuery.isError && (
          <p
            role="status"
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            {lang === "vi"
              ? "Không tải được bản nháp đã lưu; tự động lưu tạm tạm dừng để không ghi đè."
              : "Could not load the saved draft; autosave is paused so it is not overwritten."}
          </p>
        )}

        {/* Block B: Form khám lâm sàng, sinh hiệu, ICD-10 và kê đơn thuốc */}
        {/* key: reset form state only when the appointment or saved version changes */}
        <ClinicalExamForm
          key={`${lichHen.id}:${ketQua?.phienBan ?? 0}`}
          hoSoKham={hoSoKham}
          onSaveExamResult={saveExamResult}
          onOpenHistory={(id) => setSelectedHistoryId(id)}
          isSaving={isSavingExamResult}
          onSaveSuccess={handleExamSuccess}
          serverDraft={draftQuery.data ?? null}
          loadFailed={draftQuery.isError}
        />
      </div>

      {/* 3. Modal xem audit log lịch sử sửa bệnh án */}
      <MedicalRecordHistoryModal
        isOpen={Boolean(selectedHistoryId)}
        onClose={() => setSelectedHistoryId(null)}
        data={lichSuSua}
        isLoading={isLoadingLichSuSua}
      />
    </div>
  );
}
