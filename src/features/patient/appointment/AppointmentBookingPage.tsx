import { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  ShieldCheck,
  Clock,
  Sparkles,
  ShieldAlert,
  LogOut,
  CircleHelp,
} from "lucide-react";
import { Header } from "@/features/landing/components/header/Header";
import { Footer } from "@/features/landing/components/footer/Footer";
import { Container } from "@/shared/components/layout/Container";
import { useLanguage } from "@/shared/context/LanguageContext";
import { useAuth } from "@/shared/context/AuthContext";
import { patientBookingService } from "@/services/booking";
import { doctorService } from "@/services/catalog";
import { notifyAuth } from "@/utils/authNotification";
import type { AppointmentFormValues } from "./appointment.types";
import type { DatLichRequest, DatLichResponse } from "@/types/booking.type";
import {
  getUpcomingBookingDays,
  calculateAgeInYears,
  isSpecialtyPediatric,
} from "./appointment.utils";
import { ServiceTimeStep } from "./components/ServiceTimeStep";
import { PatientInfoStep } from "./components/PatientInfoStep";
import { BookingSummaryCard } from "./components/BookingSummaryCard";
import { BookingSuccessModal } from "./components/BookingSuccessModal";
import { useDanhSachChuyenKhoa, useDanhSachBacSi } from "@/hooks/useCatalog";
import { useThongTinDatLich } from "@/hooks/useBooking";
import { useProductTour } from "@/hooks/useProductTour";
import { appointmentBookingTourSteps } from "@/shared/tourSteps";

export function AppointmentBookingPage() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { user, logout, isLoadingSession } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { startTour } = useProductTour({
    pageKey: "appointment_guest",
    steps: appointmentBookingTourSteps,
    enabled: !isLoadingSession && !user,
  });

  const isStaffRole = user?.role === "doctor" || user?.role === "admin";
  const staffRoleTitle =
    user?.role === "doctor"
      ? vi
        ? "Bác sĩ"
        : "Doctor"
      : user?.role === "admin"
        ? vi
          ? "Quản trị viên"
          : "Administrator"
        : "";

  const handleLogoutAndBookAsGuest = async () => {
    try {
      await logout();
      notifyAuth(
        "info",
        vi ? "Đã chuyển sang vai trò Khách" : "Switched to Guest",
        vi
          ? "Bạn đã đăng xuất tài khoản làm việc. Giờ đây bạn có thể hoàn tất đặt lịch khám như Khách."
          : "You have signed out of your staff account. You can now complete booking as a Guest.",
      );
    } catch {
      // ignore
    }
  };
  const queryParams = new URLSearchParams(location.search);
  const queryShiftId = queryParams.get("idLichLamViec");
  const querySlot = queryParams.get("gioBatDauKhung") || "";
  const followupTicket = queryParams.get("followup");

  // Mặc định chọn ngày mai hoặc hôm nay
  const defaultDates = getUpcomingBookingDays(2);
  const defaultDate =
    defaultDates[1]?.dateStr || defaultDates[0]?.dateStr || "";

  // Router navigation state (khi bệnh nhân bấm "Đặt khám" từ trang Bác sĩ hoặc Chuyên khoa)
  const routerState = location.state as
    | {
        specialtyId?: string | number;
        doctorId?: string | number;
        date?: string;
        location?: string;
      }
    | undefined;

  const [formValues, setFormValues] = useState<AppointmentFormValues>({
    specialtyId: routerState?.specialtyId
      ? String(routerState.specialtyId)
      : queryParams.get("idChuyenKhoa") || "",
    doctorId: routerState?.doctorId
      ? String(routerState.doctorId)
      : queryParams.get("idBacSi") || "",
    date: routerState?.date || queryParams.get("ngay") || defaultDate,
    slotId: querySlot
      ? queryShiftId
        ? `${queryShiftId}-${querySlot}`
        : `gop-${querySlot}`
      : "",
    slotTime: querySlot,
    gioBatDauKhung: querySlot,
    idLichLamViec: queryShiftId ? Number(queryShiftId) : undefined,
    patientName: "",
    patientDob: "",
    patientGender: "NAM",
    patientPhone: "",
    patientCccd: "",
    patientEmail: user?.email || "",
    reason: "",
    childDob: "",
    childGender: "",
    guardianName: "",
    guardianCccd: "",
    guardianPhone: "",
    guardianRelationship: "CHA",
  });
  const [bookForSelf, setBookForSelf] = useState(true);
  const [saveRelative, setSaveRelative] = useState(true);
  const [selectedRelativeId, setSelectedRelativeId] = useState("");
  const { thongTin: bookingInfo } = useThongTinDatLich(
    user?.role === "patient",
  );

  useEffect(() => {
    if (user?.role !== "patient" || !bookingInfo) return;
    setBookForSelf(bookingInfo.banThan?.trangThaiLienKet !== "CHO_XAC_MINH");
    const profile = bookingInfo.banThan;
    if (profile)
      setFormValues((previous) => ({
        ...previous,
        patientName: profile.hoTen ?? previous.patientName,
        patientDob: profile.ngaySinh ?? previous.patientDob,
        patientGender: profile.gioiTinh ?? previous.patientGender,
        patientPhone: profile.soDienThoai ?? previous.patientPhone,
        patientCccd: profile.cccd ?? previous.patientCccd,
        patientAddress: profile.diaChi ?? previous.patientAddress,
        patientEmail: bookingInfo.emailTaiKhoan || previous.patientEmail,
        childDob: profile.ngaySinh ?? previous.childDob,
        childGender: profile.gioiTinh ?? previous.childGender,
        hasHealthInsurance: Boolean(profile.soBaoHiemYTe),
        healthInsuranceNumber: profile.soBaoHiemYTe ?? previous.healthInsuranceNumber,
      }));
  }, [bookingInfo, user?.role]);

  // Fetch danh sách chuyên khoa để resolve tên & kiểm tra chuyên khoa Nhi
  const { danhSach: danhSachChuyenKhoa } = useDanhSachChuyenKhoa({
    kichThuoc: 50,
  });

  // Nếu người dùng chọn bác sĩ từ Chatbot hoặc URL mà chưa có chuyên khoa, tự động tra cứu chuyên khoa của bác sĩ
  const preselectedDoctorId = formValues.doctorId ? Number(formValues.doctorId) : undefined;
  const { data: doctorDetailRes } = useQuery({
    queryKey: ["catalog", "doctor-public-detail", preselectedDoctorId],
    queryFn: () => doctorService.getChiTietBacSi(preselectedDoctorId!),
    enabled: Boolean(preselectedDoctorId && !formValues.specialtyId),
  });

  useEffect(() => {
    if (doctorDetailRes?.duLieu?.idChuyenKhoa && !formValues.specialtyId) {
      setFormValues((prev) => ({
        ...prev,
        specialtyId: String(doctorDetailRes.duLieu?.idChuyenKhoa),
      }));
    }
  }, [doctorDetailRes, formValues.specialtyId]);

  // Tự động chọn chuyên khoa đầu tiên nếu người dùng không chọn trước chuyên khoa lẫn bác sĩ
  useEffect(() => {
    if (
      !formValues.specialtyId &&
      !formValues.doctorId &&
      danhSachChuyenKhoa.length > 0
    ) {
      setFormValues((prev) => ({
        ...prev,
        specialtyId: String(danhSachChuyenKhoa[0].id),
      }));
    }
  }, [danhSachChuyenKhoa, formValues.specialtyId, formValues.doctorId]);

  // Fetch danh sách bác sĩ của chuyên khoa
  const idChuyenKhoaNum = formValues.specialtyId
    ? Number(formValues.specialtyId)
    : undefined;
  const { danhSach: danhSachBacSi } = useDanhSachBacSi(
    idChuyenKhoaNum && !isNaN(idChuyenKhoaNum)
      ? { idChuyenKhoa: idChuyenKhoaNum, kichThuoc: 50 }
      : { kichThuoc: 50 },
  );
  const selectedSpecialty = useMemo(
    () =>
      danhSachChuyenKhoa.find((s) => String(s.id) === formValues.specialtyId),
    [danhSachChuyenKhoa, formValues.specialtyId],
  );

  const selectedDoctor = useMemo(
    () => danhSachBacSi.find((d) => String(d.id) === formValues.doctorId),
    [danhSachBacSi, formValues.doctorId],
  );

  const isPediatric = isSpecialtyPediatric(selectedSpecialty?.tenChuyenKhoa);

  // Điền sẵn thông tin khi bệnh nhân đã đăng nhập
  useEffect(() => {
    if (user?.role !== "patient") return;
    setFormValues((previous) => ({
      ...previous,
      patientName: isPediatric
        ? previous.patientName
        : previous.patientName || user.name,
      patientPhone: isPediatric
        ? previous.patientPhone
        : previous.patientPhone || user.phone || "",
      guardianName: isPediatric
        ? previous.guardianName || user.name
        : previous.guardianName,
      guardianPhone: isPediatric
        ? previous.guardianPhone || user.phone || ""
        : previous.guardianPhone,
    }));
  }, [user, isPediatric]);

  // Đồng bộ routerState khi chuyển trang
  useEffect(() => {
    if (routerState?.specialtyId) {
      setFormValues((prev) => ({
        ...prev,
        specialtyId: String(routerState.specialtyId),
        date: routerState.date || prev.date,
        doctorId: routerState.doctorId
          ? String(routerState.doctorId)
          : prev.doctorId,
      }));
    }
  }, [routerState]);

  useEffect(() => {
    if (!followupTicket) return;
    let cancelled = false;
    void patientBookingService
      .traCuuPhieuKham(followupTicket)
      .then(async (response) => {
        const doctorId = response.duLieu?.bacSi?.id;
        if (!response.thanhCong || !doctorId) return;
        const doctor = await doctorService.getChiTietBacSi(doctorId);
        if (!cancelled && doctor.duLieu) {
          setFormValues((previous) => ({
            ...previous,
            doctorId: String(doctorId),
            specialtyId: String(doctor.duLieu!.idChuyenKhoa),
          }));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [followupTicket]);

  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof AppointmentFormValues, string>>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [bookingCode, setBookingCode] = useState("");
  const [bookingResult, setBookingResult] = useState<DatLichResponse | null>(
    null,
  );

  const handleFieldChange = (
    field: keyof AppointmentFormValues,
    value: any,
  ) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof AppointmentFormValues, string>> = {};
    const phoneRegex = /^0\d{9}$/;

    // 1. Chuyên khoa, Ngày, Khung giờ
    if (!formValues.specialtyId) {
      errors.specialtyId =
        lang === "vi"
          ? "Vui lòng chọn chuyên khoa cần khám."
          : "Please select a specialty.";
    }

    if (!formValues.date) {
      errors.date =
        lang === "vi"
          ? "Vui lòng chọn ngày khám."
          : "Please select an appointment date.";
    }

    if (!formValues.slotId || !formValues.gioBatDauKhung) {
      errors.slotId =
        lang === "vi"
          ? "Vui lòng chọn khung giờ khám còn chỗ."
          : "Please select an available time slot.";
    }

    // 2. Họ tên bệnh nhân
    if (!formValues.patientName.trim()) {
      errors.patientName = isPediatric
        ? lang === "vi"
          ? "Họ và tên bệnh nhi không được để trống."
          : "Child full name cannot be empty."
        : lang === "vi"
          ? "Họ và tên người khám không được để trống."
          : "Patient full name cannot be empty.";
    } else if (formValues.patientName.trim().length > 150) {
      errors.patientName =
        lang === "vi"
          ? "Họ và tên tối đa 150 ký tự."
          : "Full name cannot exceed 150 characters.";
    }

    // 3. Ngày sinh bệnh nhân
    const effectiveDob = isPediatric
      ? formValues.childDob
      : formValues.patientDob;
    if (!effectiveDob) {
      const errDob =
        lang === "vi"
          ? "Vui lòng chọn ngày sinh để xác định hồ sơ và độ tuổi."
          : "Date of birth is required.";
      if (isPediatric) errors.childDob = errDob;
      else errors.patientDob = errDob;
    } else {
      const dob = new Date(effectiveDob);
      const today = new Date();
      dob.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      if (dob > today) {
        const errFuture =
          lang === "vi"
            ? "Ngày sinh không thể ở tương lai."
            : "Birth date cannot be in the future.";
        if (isPediatric) errors.childDob = errFuture;
        else errors.patientDob = errFuture;
      }
    }

    // 4. Giới tính
    if (!formValues.patientGender) {
      errors.patientGender =
        lang === "vi" ? "Vui lòng chọn giới tính." : "Please select gender.";
    }

    // 5. Lý do khám (Tùy chọn, chỉ kiểm tra độ dài tối đa)
    if (formValues.reason?.trim() && formValues.reason.trim().length > 500) {
      errors.reason =
        lang === "vi"
          ? "Lý do khám tối đa 500 ký tự."
          : "Reason for visit cannot exceed 500 characters.";
    }

    // 6. Quy tắc tuổi: dưới 18 tuổi hoặc chuyên khoa Nhi bắt buộc có Người giám hộ
    const ageYears = calculateAgeInYears(effectiveDob, formValues.date);
    const isMinor = isPediatric || (effectiveDob ? ageYears < 18 : false);

    const cleanPatientPhone = formValues.patientPhone.replace(/\s+/g, "");
    const cleanPatientCccd = formValues.patientCccd.replace(/\s+/g, "");
    const cleanGuardianPhone = (formValues.guardianPhone || "").replace(/\s+/g, "");
    const cleanGuardianCccd = (formValues.guardianCccd || "").replace(/\s+/g, "");

    if (isMinor) {
      // Người giám hộ bắt buộc
      if (!formValues.guardianName?.trim()) {
        errors.guardianName =
          lang === "vi"
            ? "Người khám dưới 18 tuổi bắt buộc điền họ tên người giám hộ."
            : "Guardian name is required for minors.";
      }

      if (!cleanGuardianCccd) {
        errors.guardianCccd =
          lang === "vi"
            ? "Vui lòng nhập số CCCD của người giám hộ (12 chữ số)."
            : "Guardian Citizen ID (12 digits) is required.";
      } else if (!/^\d{12}$/.test(cleanGuardianCccd)) {
        errors.guardianCccd =
          lang === "vi"
            ? "Số CCCD người giám hộ phải gồm đúng 12 chữ số."
            : "Guardian ID must be exactly 12 digits.";
      }

      if (!cleanGuardianPhone) {
        errors.guardianPhone =
          lang === "vi"
            ? "Vui lòng nhập số điện thoại người giám hộ."
            : "Guardian phone is required.";
      } else if (!phoneRegex.test(cleanGuardianPhone)) {
        errors.guardianPhone =
          lang === "vi"
            ? "Số điện thoại người giám hộ phải đúng 10 chữ số, bắt đầu bằng số 0."
            : "Guardian phone must be 10 digits starting with 0.";
      }
    } else {
      // Người lớn (>= 18 tuổi): Bắt buộc Số điện thoại & CCCD 12 số
      if (!cleanPatientPhone) {
        errors.patientPhone =
          lang === "vi"
            ? "Số điện thoại bắt buộc để nhận thông tin lịch hẹn."
            : "Phone number is required.";
      } else if (!phoneRegex.test(cleanPatientPhone)) {
        errors.patientPhone =
          lang === "vi"
            ? "Số điện thoại phải đúng 10 chữ số, bắt đầu bằng số 0 (VD: 0912 345 678)."
            : "Phone number must be exactly 10 digits starting with 0.";
      }

      if (!cleanPatientCccd) {
        errors.patientCccd =
          lang === "vi"
            ? "Số CCCD là định danh bắt buộc đối với người khám từ đủ 18 tuổi."
            : "Citizen ID (CCCD) is required for adult patients.";
      } else if (!/^\d{12}$/.test(cleanPatientCccd)) {
        errors.patientCccd =
          lang === "vi"
            ? "Số CCCD phải gồm đúng 12 chữ số hợp lệ."
            : "Citizen ID must be exactly 12 digits.";
      }
    }

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      notifyAuth(
        "error",
        lang === "vi" ? "Thông tin chưa hợp lệ" : "Incomplete Information",
        lang === "vi"
          ? "Vui lòng kiểm tra và điền đầy đủ các mục được đánh dấu đỏ."
          : "Please complete all required fields highlighted in red.",
      );
      window.scrollTo({ top: 120, behavior: "smooth" });
      return false;
    }

    return true;
  };

  const handleBookingSubmit = async () => {
    if (isStaffRole) {
      notifyAuth(
        "error",
        vi ? "Không thể đặt lịch cá nhân" : "Staff Booking Restricted",
        vi
          ? `Tài khoản ${staffRoleTitle} không được phép đặt lịch cá nhân bằng tài khoản làm việc. Vui lòng bấm 'Đăng xuất để tiếp tục đặt như Khách'.`
          : `${staffRoleTitle} accounts cannot book personal appointments. Please sign out to book as Guest.`,
      );
      return;
    }

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const effectiveDob = isPediatric
        ? formValues.childDob
        : formValues.patientDob;
      const ageYears = calculateAgeInYears(effectiveDob, formValues.date);
      const isMinor = isPediatric || (effectiveDob ? ageYears < 18 : false);

      // Quy tắc backend DatLichRequest:
      // Gửi idLichLamViec (chọn bác sĩ) hoặc idChuyenKhoa (bác sĩ bất kỳ), KHÔNG gửi cả hai
      const idLichLamViecNum =
        formValues.doctorId && formValues.idLichLamViec
          ? Number(formValues.idLichLamViec)
          : undefined;
      const idChuyenKhoaNum =
        !formValues.doctorId && formValues.specialtyId
          ? Number(formValues.specialtyId)
          : undefined;

      // Chuẩn hóa giờ bắt đầu khung sang ISO LocalDateTime: "YYYY-MM-DDTHH:mm:ss"
      let gioBatDauKhung = formValues.gioBatDauKhung;
      if (!gioBatDauKhung.includes("T")) {
        const timePart = formValues.slotTime.slice(0, 5) || "08:00";
        gioBatDauKhung = `${formValues.date}T${timePart}:00`;
      }

      const cleanPatientPhone = formValues.patientPhone.replace(/\s+/g, "");
      const cleanGuardianPhone = (formValues.guardianPhone || "").replace(/\s+/g, "");
      const cleanPatientCccd = formValues.patientCccd?.replace(/\s+/g, "");
      const cleanGuardianCccd = formValues.guardianCccd?.replace(/\s+/g, "");

      const requestPayload: DatLichRequest = {
        idLichLamViec: idLichLamViecNum,
        idChuyenKhoa: idChuyenKhoaNum,
        gioBatDauKhung,
        lyDoKham:
          formValues.reason?.trim() ||
          (isPediatric
            ? "Khám bệnh cho trẻ"
            : "Khám sức khỏe tổng quát / Theo yêu cầu"),
        datChoBanThan: Boolean(user?.role === "patient" && bookForSelf),
        luuNguoiThan: Boolean(
          user?.role === "patient" && !bookForSelf && saveRelative,
        ),
        benhNhan: {
          hoTen: formValues.patientName.trim(),
          ngaySinh: effectiveDob!,
          gioiTinh: formValues.patientGender,
          soDienThoai: cleanPatientPhone || cleanGuardianPhone,
          cccd: cleanPatientCccd || undefined,
          email: formValues.patientEmail?.trim() || user?.email || undefined,
          soBaoHiemYTe:
            formValues.hasHealthInsurance && formValues.healthInsuranceNumber?.trim()
              ? formValues.healthInsuranceNumber.trim().toUpperCase()
              : undefined,
        },
        nguoiGiamHo: isMinor
          ? {
              hoTen: formValues.guardianName!.trim(),
              quanHe: formValues.guardianRelationship ?? "CHA",
              soDienThoai: cleanGuardianPhone,
              cccd: cleanGuardianCccd!,
            }
          : undefined,
      };

      const response = await patientBookingService.datLich(requestPayload);

      if (response.thanhCong && response.duLieu) {
        const result = response.duLieu;
        setBookingResult(result);
        const code = result.maTraCuu || result.maPhieuKham;
        setBookingCode(code);
        setIsSuccessModalOpen(true);
        notifyAuth(
          "success",
          lang === "vi" ? "Đặt lịch thành công!" : "Appointment Booked!",
          lang === "vi"
            ? `Mã phiếu khám: ${code}. eClinic đã ghi nhận lịch hẹn của bạn.`
            : `Booking code: ${code}. eClinic has confirmed your booking.`,
        );
      } else {
        throw new Error(response.thongDiep || "Đặt lịch không thành công");
      }
    } catch (err: any) {
      // TUYỆT ĐỐI KHÔNG FALLBACK VÀO LOCAL STORAGE
      const isForbiddenStaff =
        err?.response?.status === 403 ||
        err?.response?.data?.maLoi === "KHONG_CO_QUYEN" ||
        err?.response?.data?.thongDiep?.toLowerCase().includes("vai trò");

      const errorMessage = isForbiddenStaff
        ? (vi
            ? "Tài khoản Bác sĩ / Quản trị viên không thể đặt lịch khám cá nhân; vui lòng đăng xuất để đặt dưới vai trò Khách."
            : "Staff accounts cannot book personal appointments; please sign out to book as a Guest.")
        : (err?.response?.data?.thongDiep ||
          err?.response?.data?.maLoi ||
          err?.message ||
          (lang === "vi"
            ? "Có lỗi xảy ra khi kết nối máy chủ. Vui lòng thử lại sau."
            : "An error occurred while communicating with the server."));
      notifyAuth(
        "error",
        lang === "vi" ? "Đặt lịch thất bại" : "Booking Failed",
        errorMessage,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setIsSuccessModalOpen(false);
    setBookingResult(null);
    setFormValues((prev) => ({
      ...prev,
      slotId: "",
      slotTime: "",
      gioBatDauKhung: "",
      idLichLamViec: undefined,
      reason: "",
      patientName: "",
      patientDob: "",
      patientGender: "NAM",
      patientPhone: "",
      patientCccd: "",
      childDob: "",
      childGender: "",
      guardianName: "",
      guardianCccd: "",
      guardianPhone: "",
      hasHealthInsurance: false,
      healthInsuranceNumber: "",
    }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleGoHome = () => {
    setIsSuccessModalOpen(false);
    navigate(user?.role === "patient" ? "/patient/appointments" : "/home");
  };

  const specialtyDisplayName = selectedSpecialty
    ? selectedSpecialty.tenChuyenKhoa
    : undefined;

  const doctorDisplayName = selectedDoctor
    ? `${selectedDoctor.hocVi ? selectedDoctor.hocVi + " " : ""}${selectedDoctor.hoTen}`
    : undefined;

  return (
    <div className="min-h-screen bg-[#f4f7f4] flex flex-col font-body">
      {!isSuccessModalOpen && <Header />}

      <main className="flex-1 py-8 sm:py-12">
        <Container>
          {/* Page Banner Header */}
          <div className="bg-linear-to-r from-[#0f4d3a] to-[#173127] rounded-3xl p-6 sm:p-10 text-white shadow-xl mb-8 relative overflow-hidden">
            <div className="relative z-10 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-emerald-200 text-xs font-semibold mb-3 border border-white/10">
                <Sparkles size={14} className="text-[#e8792b]" />
                <span>
                  {lang === "vi"
                    ? "Hệ thống đặt lịch khám trực tuyến 24/7"
                    : "Online 24/7 Appointment Booking"}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold font-display uppercase tracking-tight text-white mb-2">
                {lang === "vi"
                  ? "Đăng ký khám bệnh trực tuyến"
                  : "Book an Appointment"}
              </h1>
              <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed">
                {lang === "vi"
                  ? "Chủ động lựa chọn chuyên khoa, bác sĩ, ngày và khung giờ khám mong muốn. Hồ sơ sức khỏe được liên kết tự động qua số CCCD."
                  : "Choose your preferred specialty, doctor, date, and time slot. Your health records are securely linked via Citizen ID."}
              </p>

              {!isLoadingSession && !user && (
                <button
                  type="button"
                  onClick={startTour}
                  className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <CircleHelp size={16} aria-hidden="true" />
                  <span>{vi ? "Hướng dẫn" : "Guide"}</span>
                </button>
              )}

              {/* Badges */}
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 mt-6 pt-4 border-t border-white/15 text-xs text-emerald-100">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-[#e8792b]" />
                  <span>
                    {lang === "vi"
                      ? "Xác nhận tức thì"
                      : "Instant Confirmation"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-[#e8792b]" />
                  <span>
                    {lang === "vi"
                      ? "Bảo mật hồ sơ y tế"
                      : "Secure Medical Records"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarDays size={16} className="text-[#e8792b]" />
                  <span>
                    {lang === "vi"
                      ? "Miễn phí đổi lịch hẹn"
                      : "Free Rescheduling"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Policy Alert Banner for Staff Roles (BAC_SI / QUAN_TRI_VIEN) */}
          {isStaffRole && (
            <div className="mb-8 rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div className="p-3 rounded-xl bg-amber-100 text-amber-800 shrink-0">
                  <ShieldAlert size={28} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-xs font-extrabold text-amber-900 uppercase tracking-wide">
                      {vi ? "Quy định phân quyền eClinic" : "Access Control Policy"}
                    </span>
                    <h3 className="font-bold text-amber-950 text-base">
                      {vi
                        ? `Tài khoản ${staffRoleTitle} không thể đặt lịch khám cá nhân`
                        : `${staffRoleTitle} accounts cannot book personal appointments`}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-amber-900 leading-relaxed mb-4">
                    {vi
                      ? "Theo quy chế của hệ thống eClinic, tài khoản làm việc của Bác sĩ và Quản trị viên không được dùng để đặt lịch khám bệnh cho bản thân. Vui lòng đăng xuất để đặt lịch dưới vai trò Khách (KHACH), hoặc đăng nhập bằng tài khoản Bệnh nhân riêng."
                      : "Staff accounts are restricted from booking personal appointments. Please sign out to book as a Guest, or sign in with a Patient account."}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleLogoutAndBookAsGuest}
                      className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-800 transition-all cursor-pointer"
                    >
                      <LogOut size={15} />
                      <span>
                        {vi
                          ? "Đăng xuất để tiếp tục đặt như Khách"
                          : "Sign Out to Book as Guest"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          user?.role === "doctor"
                            ? "/doctor/dashboard"
                            : "/admin/dashboard",
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100/60 transition-all cursor-pointer"
                    >
                      <span>
                        {vi ? "Quay lại Bàn làm việc" : "Back to Workspace"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Form and Summary Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Form Steps */}
            <div className="lg:col-span-8 space-y-8">
              {/* Step 1: Nhóm Dịch vụ & Thời gian khám */}
              <ServiceTimeStep
                lang={lang}
                formValues={formValues}
                onChange={handleFieldChange}
                errors={formErrors}
              />

              {user?.role === "patient" && bookingInfo && (
                <section className="grid gap-4 border-y border-slate-200 bg-white py-5">
                  <h2 className="text-sm font-bold text-slate-900">
                    {lang === "vi" ? "Đặt lịch cho" : "Booking for"}
                  </h2>
                  {bookingInfo.banThan?.trangThaiLienKet === "CHO_XAC_MINH" && (
                    <p className="text-sm text-amber-800">
                      {lang === "vi"
                        ? "Hồ sơ của bạn đang chờ xác minh, hiện chưa thể đặt lịch cho bản thân."
                        : "Your patient profile is awaiting verification, so self-booking is unavailable."}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={
                        bookingInfo.banThan?.trangThaiLienKet === "CHO_XAC_MINH"
                      }
                      aria-pressed={bookForSelf}
                      className={`border px-4 py-2 text-sm font-semibold disabled:opacity-50 ${bookForSelf ? "border-emerald-900 bg-emerald-900 text-white" : "border-slate-300"}`}
                      onClick={() => {
                        setBookForSelf(true);
                        setSelectedRelativeId("");
                        const profile = bookingInfo.banThan;
                        if (profile)
                          setFormValues((previous) => ({
                            ...previous,
                            patientName: profile.hoTen ?? "",
                            patientDob: profile.ngaySinh ?? "",
                            patientGender: profile.gioiTinh ?? "NAM",
                            patientPhone: profile.soDienThoai ?? "",
                            patientCccd: profile.cccd ?? "",
                            patientAddress: profile.diaChi ?? "",
                            patientEmail: bookingInfo.emailTaiKhoan ?? "",
                            childDob: profile.ngaySinh ?? "",
                            childGender: profile.gioiTinh ?? "",
                            hasHealthInsurance: Boolean(profile.soBaoHiemYTe),
                            healthInsuranceNumber: profile.soBaoHiemYTe ?? "",
                          }));
                      }}
                    >
                      {lang === "vi" ? "Bản thân" : "Myself"}
                    </button>
                    <button
                      type="button"
                      aria-pressed={!bookForSelf}
                      className={`border px-4 py-2 text-sm font-semibold ${!bookForSelf ? "border-emerald-900 bg-emerald-900 text-white" : "border-slate-300"}`}
                      onClick={() => setBookForSelf(false)}
                    >
                      {lang === "vi" ? "Người thân" : "Family member"}
                    </button>
                  </div>
                  {!bookForSelf && (
                    <>
                      <label className="grid max-w-lg gap-1 text-xs font-semibold">
                        {lang === "vi"
                          ? "Chọn người thân đã lưu (không bắt buộc)"
                          : "Choose a saved family member (optional)"}
                        <select
                          className="border border-slate-300 px-3 py-2 text-sm"
                          value={selectedRelativeId}
                          onChange={(event) => {
                            const id = event.target.value;
                            setSelectedRelativeId(id);
                            const relative = bookingInfo.nguoiThan.find(
                              (item) => String(item.id) === id,
                            );
                            if (relative)
                              setFormValues((previous) => ({
                                ...previous,
                                patientName: relative.hoTen,
                                patientDob: relative.ngaySinh,
                                patientGender: relative.gioiTinh,
                                patientPhone: relative.soDienThoai,
                                patientCccd: relative.cccd ?? "",
                                patientEmail: relative.email ?? "",
                                patientAddress: relative.diaChi ?? "",
                                childDob: relative.ngaySinh,
                                childGender: relative.gioiTinh,
                                guardianName: relative.nguoiGiamHo?.hoTen ?? "",
                                guardianCccd: relative.nguoiGiamHo?.cccd ?? "",
                                guardianPhone:
                                  relative.nguoiGiamHo?.soDienThoai ?? "",
                                guardianRelationship:
                                  relative.nguoiGiamHo?.quanHe ?? "CHA",
                                hasHealthInsurance: Boolean(relative.soBaoHiemYTe),
                                healthInsuranceNumber: relative.soBaoHiemYTe ?? "",
                              }));
                          }}
                        >
                          <option value="">
                            {lang === "vi"
                              ? "Nhập thông tin người thân mới"
                              : "Enter a new family member"}
                          </option>
                          {bookingInfo.nguoiThan.map((relative) => (
                            <option value={relative.id} key={relative.id}>
                              {relative.hoTen}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="inline-flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={saveRelative}
                          onChange={(event) =>
                            setSaveRelative(event.target.checked)
                          }
                        />
                        {lang === "vi"
                          ? "Lưu người thân này để đặt lịch lần sau"
                          : "Save this family member for future bookings"}
                      </label>
                    </>
                  )}
                </section>
              )}

              {/* Step 2: Nhóm Thông tin Cá nhân Bệnh nhân (+ Người giám hộ nếu < 18 tuổi) */}
              <PatientInfoStep
                lang={lang}
                formValues={formValues}
                onChange={handleFieldChange}
                errors={formErrors}
                isPediatric={isPediatric}
              />
            </div>

            {/* Right Column: Sticky Summary & Confirmation */}
            <div className="lg:col-span-4 lg:sticky lg:top-24 self-start h-fit">
              <BookingSummaryCard
                lang={lang}
                formValues={formValues}
                specialtyName={specialtyDisplayName}
                doctorName={doctorDisplayName}
                isPediatric={isPediatric}
                onConfirm={handleBookingSubmit}
                isSubmitting={isSubmitting}
                isStaffBlocked={isStaffRole}
                staffRoleTitle={staffRoleTitle}
              />
            </div>
          </div>
        </Container>
      </main>

      <Footer />

      {/* Confirmation Modal */}
      <BookingSuccessModal
        onFinish={handleGoHome}
        isPatientBooking={user?.role === "patient"}
        isOpen={isSuccessModalOpen}
        onClose={() => setIsSuccessModalOpen(false)}
        onBookAnother={handleBookAnother}
        bookingCode={bookingCode}
        bookingResult={bookingResult}
        specialtyName={specialtyDisplayName}
        doctorName={doctorDisplayName}
        formValues={formValues}
        lang={lang}
        isPediatric={isPediatric}
      />
    </div>
  );
}
