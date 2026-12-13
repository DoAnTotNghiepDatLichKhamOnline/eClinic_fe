import { useState, useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
  isSameName,
  readServiceTimeParams,
  readVisitPrefillParams,
} from "./appointment.utils";
import { ServiceTimeStep } from "./components/ServiceTimeStep";
import { PatientInfoStep } from "./components/PatientInfoStep";
import { BookingSummaryCard } from "./components/BookingSummaryCard";
import { BookingSuccessModal } from "./components/BookingSuccessModal";
import { VisitPrefillNotice } from "./components/VisitPrefillNotice";
import { useHealthInsurancePrefill } from "./hooks/useHealthInsurancePrefill";
import { useVisitPrefill } from "./hooks/useVisitPrefill";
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

  const queryClient = useQueryClient();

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

  const [formValues, setFormValues] = useState<AppointmentFormValues>(() => {
    // routerState (chuyên khoa, bác sĩ, ngày) ưu tiên hơn query; khung giờ lấy từ query
    const fromUrl = readServiceTimeParams(location.search);
    // Link tái khám: chưa chọn ngày mặc định; ngày chỉ được điền khi đúng ngày + giờ tái khám còn đặt được
    const visitLink = readVisitPrefillParams(location.search);
    const isFollowupLink = visitLink?.kind === "followup" && !visitLink.nearestDay;
    return {
      specialtyId: routerState?.specialtyId
        ? String(routerState.specialtyId)
        : fromUrl?.specialtyId || "",
      doctorId: routerState?.doctorId
        ? String(routerState.doctorId)
        : fromUrl?.doctorId || "",
      date: routerState?.date || fromUrl?.date || (isFollowupLink ? "" : defaultDate),
      slotId: fromUrl?.slotId || "",
      slotTime: fromUrl?.slotTime || "",
      gioBatDauKhung: fromUrl?.gioBatDauKhung || "",
      idLichLamViec: fromUrl?.idLichLamViec,
      patientName: "",
      patientDob: "",
      patientGender: "NAM",
      patientPhone: "",
      patientEmail: user?.email || "",
      reason: "",
      childDob: "",
      childGender: "",
      guardianName: "",
      guardianPhone: "",
      guardianRelationship: "CHA",
    };
  });
  const [bookForSelf, setBookForSelf] = useState(true);
  // Tăng khi bấm "Đặt lịch khác" để các effect điền sẵn chạy lại trên form vừa xoá
  const [prefillRound, setPrefillRound] = useState(0);
  const saveRelative = true;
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
        patientAddress: profile.diaChi ?? previous.patientAddress,
        patientEmail: bookingInfo.emailTaiKhoan || previous.patientEmail,
        childDob: profile.ngaySinh ?? previous.childDob,
        childGender: profile.gioiTinh ?? previous.childGender,
      }));
  }, [bookingInfo, user?.role, prefillRound]);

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
  // Cùng quy tắc với validateForm: khoa Nhi hoặc người khám dưới 18 tuổi thì cần người giám hộ
  const dobForAge = isPediatric ? formValues.childDob : formValues.patientDob;
  const needsGuardian =
    isPediatric ||
    (dobForAge ? calculateAgeInYears(dobForAge, formValues.date) < 18 : false);
  const accountPhone = user?.phone || bookingInfo?.banThan?.soDienThoai || "";
  // "Có thẻ BHYT" điền sẵn theo người đang được đặt lịch (bản thân / người thân đã lưu); khách không điền sẵn
  const { rememberManualChoice, preselected: healthInsurancePreselected } =
    useHealthInsurancePrefill({
      bookingInfo: user?.role === "patient" ? bookingInfo : null,
      accountName: user?.name,
      patientName: formValues.patientName,
      dob: dobForAge ?? "",
      isMinor: needsGuardian,
      prefillRound,
      hasHealthInsurance: Boolean(formValues.hasHealthInsurance),
      setFormValues,
    });

  // Điền sẵn thông tin khi bệnh nhân đã đăng nhập; người giám hộ mặc định là chủ tài khoản
  useEffect(() => {
    if (user?.role !== "patient") return;
    setFormValues((previous) => ({
      ...previous,
      patientName: isPediatric
        ? previous.patientName
        : previous.patientName || user.name,
      patientPhone: isPediatric
        ? previous.patientPhone
        : previous.patientPhone || accountPhone,
      guardianName: needsGuardian
        ? previous.guardianName || user.name
        : previous.guardianName,
      guardianPhone: needsGuardian
        ? previous.guardianPhone || accountPhone
        : previous.guardianPhone,
    }));
  }, [user, isPediatric, needsGuardian, accountPhone, prefillRound]);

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

  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof AppointmentFormValues, string>>
  >({});

  // Trang đang mở mà bấm gợi ý của chatbot (cùng route nên không remount): áp lại chuyên khoa,
  // bác sĩ, ngày, khung giờ từ URL. Theo location.key để bấm lại cùng một gợi ý vẫn áp lại;
  // lần mount đã do useState khởi tạo nên bỏ qua. Thông tin bệnh nhân giữ nguyên.
  const [revealRequest, setRevealRequest] = useState(0);
  const appliedLocationKeyRef = useRef(location.key);
  useEffect(() => {
    if (appliedLocationKeyRef.current === location.key) return;
    appliedLocationKeyRef.current = location.key;
    const fromUrl = readServiceTimeParams(location.search);
    if (!fromUrl) return;
    setFormValues((prev) => ({
      ...prev,
      ...fromUrl,
      date: fromUrl.date || prev.date,
    }));
    setFormErrors((prev) => {
      const next = { ...prev };
      delete next.specialtyId;
      delete next.doctorId;
      delete next.date;
      delete next.slotId;
      return next;
    });
    setRevealRequest((round) => round + 1);
  }, [location.key, location.search]);

  // Link "Đặt lịch tái khám" / "Đặt lại lịch": gọi sau các effect điền sẵn và áp lại URL để chạy sau chúng
  const visitPrefill = useVisitPrefill({
    search: location.search,
    locationKey: location.key,
    user,
    isLoadingSession,
    formValues,
    setFormValues,
  });

  // Ngày tái khám không dùng được: lỗi ở ô ngày như khi bấm đặt lịch mà chưa chọn ngày, mỗi location.key một lần.
  // Chọn ngày thì handleFieldChange xoá lỗi như lỗi kiểm tra thường.
  const { fieldError: prefillFieldError } = visitPrefill;
  const prefillErrorKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!prefillFieldError || prefillErrorKeyRef.current === location.key) return;
    prefillErrorKeyRef.current = location.key;
    setFormErrors((prev) => ({
      ...prev,
      [prefillFieldError.field]: vi ? prefillFieldError.vi : prefillFieldError.en,
    }));
  }, [prefillFieldError, location.key, vi]);

  // Đã điền đủ khung giờ: cuộn tới phần xác nhận; lỗi ở ô ngày: cuộn tới bước chọn ngày. Mỗi location.key một lần,
  // chờ ~350ms sau khi có chuyên khoa để lần cuộn tới thẻ chuyên khoa của ServiceTimeStep không đè lên.
  const formGridRef = useRef<HTMLDivElement | null>(null);
  const scrolledLocationKeyRef = useRef<string | null>(null);
  const prefillScrollTarget =
    visitPrefill.status === "filled" ? "confirm" : prefillFieldError ? "date" : "";
  useEffect(() => {
    if (!prefillScrollTarget || !selectedSpecialty) return;
    if (scrolledLocationKeyRef.current === location.key) return;
    const timer = window.setTimeout(() => {
      scrolledLocationKeyRef.current = location.key;
      if (prefillScrollTarget === "confirm") {
        formGridRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
        return;
      }
      const dateSection = formGridRef.current?.querySelector('[data-tour="appointment-date"]');
      if (dateSection) {
        // Chừa chỗ cho header dính phía trên (như scroll-mt-24 của các bước)
        const top = dateSection.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top, behavior: "smooth" });
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [prefillScrollTarget, selectedSpecialty, location.key]);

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
    // Chỉ nút BHYT ở bước thông tin người khám đổi trường này: là lựa chọn bấm tay, không điền sẵn đè lên nữa
    if (field === "hasHealthInsurance") rememberManualChoice(Boolean(value));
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
    const cleanGuardianPhone = (formValues.guardianPhone || "").replace(/\s+/g, "");

    if (isMinor) {
      // Người giám hộ bắt buộc
      if (!formValues.guardianName?.trim()) {
        errors.guardianName =
          lang === "vi"
            ? "Người khám dưới 18 tuổi bắt buộc điền họ tên người giám hộ."
            : "Guardian name is required for minors.";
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
      // Người lớn (>= 18 tuổi): bắt buộc số điện thoại (định danh hồ sơ khám)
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
      // "Đặt cho bản thân" chỉ khi người khám là người lớn trùng họ tên (và ngày sinh, nếu hồ sơ đã có) với hồ sơ của
      // tài khoản; còn lại là đặt cho người thân (backend từ chối "bản thân" khi họ tên / ngày sinh không khớp)
      const ownProfile = bookingInfo?.banThan;
      const datChoBanThan =
        user?.role === "patient" &&
        bookForSelf &&
        !isMinor &&
        isSameName(formValues.patientName, ownProfile?.hoTen ?? user.name) &&
        (!ownProfile?.ngaySinh || ownProfile.ngaySinh === effectiveDob);

      const requestPayload: DatLichRequest = {
        idLichLamViec: idLichLamViecNum,
        idChuyenKhoa: idChuyenKhoaNum,
        gioBatDauKhung,
        lyDoKham:
          formValues.reason?.trim() ||
          (isPediatric
            ? "Khám bệnh cho trẻ"
            : "Khám sức khỏe tổng quát / Theo yêu cầu"),
        datChoBanThan,
        luuNguoiThan: user?.role === "patient" && !datChoBanThan && saveRelative,
        benhNhan: {
          hoTen: formValues.patientName.trim(),
          ngaySinh: effectiveDob!,
          gioiTinh: formValues.patientGender,
          soDienThoai: cleanPatientPhone || cleanGuardianPhone,
          email: formValues.patientEmail?.trim() || user?.email || undefined,
          coBaoHiemYTe: Boolean(formValues.hasHealthInsurance),
        },
        nguoiGiamHo: isMinor
          ? {
              hoTen: formValues.guardianName!.trim(),
              quanHe: formValues.guardianRelationship ?? "CHA",
              soDienThoai: cleanGuardianPhone,
            }
          : undefined,
      };

      const response = await patientBookingService.datLich(requestPayload);

      if (response.thanhCong && response.duLieu) {
        const result = response.duLieu;
        void queryClient.invalidateQueries({ queryKey: ["booking"] });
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
    // Chạy lại các bước điền sẵn từ tài khoản sau khi xoá form
    setPrefillRound((round) => round + 1);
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
      childDob: "",
      childGender: "",
      guardianName: "",
      guardianPhone: "",
      hasHealthInsurance: false,
    }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleGoHome = () => {
    setIsSuccessModalOpen(false);
    navigate(user?.role === "patient" ? "/patient/my-appointments" : "/home");
  };

  const specialtyDisplayName = selectedSpecialty
    ? selectedSpecialty.tenChuyenKhoa
    : undefined;

  const doctorDisplayName = selectedDoctor
    ? `${selectedDoctor.hocVi ? selectedDoctor.hocVi + " " : ""}${selectedDoctor.hoTen}`
    : undefined;

  return (
    <div className="min-h-screen bg-paper flex flex-col font-body">
      {!isSuccessModalOpen && <Header />}

      <main className="flex-1 py-8 sm:py-12">
        <Container>
          {/* Page Banner Header */}
          <div className="bg-linear-to-r from-navy to-ink rounded-3xl p-6 sm:p-10 text-white shadow-xl mb-8 relative overflow-hidden">
            <div className="relative z-10 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-emerald-200 text-xs font-semibold mb-3 border border-white/10">
                <Sparkles size={14} className="text-teal" />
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
                  ? "Chủ động lựa chọn chuyên khoa, bác sĩ, ngày và khung giờ khám mong muốn. Hồ sơ sức khỏe được liên kết tự động qua số điện thoại của bạn."
                  : "Choose your preferred specialty, doctor, date, and time slot. Your health records are linked automatically by your phone number."}
              </p>

              {!isLoadingSession && !user && (
                <button
                  type="button"
                  onClick={startTour}
                  className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <CircleHelp size={16} aria-hidden="true" />
                  <span>{vi ? "Hướng dẫn" : "Guide"}</span>
                </button>
              )}

              {/* Badges */}
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 mt-6 pt-4 border-t border-white/15 text-xs text-emerald-100">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-teal" />
                  <span>
                    {lang === "vi"
                      ? "Xác nhận tức thì"
                      : "Instant Confirmation"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-teal" />
                  <span>
                    {lang === "vi"
                      ? "Bảo mật hồ sơ y tế"
                      : "Secure Medical Records"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarDays size={16} className="text-teal" />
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

          {visitPrefill.active && visitPrefill.showNotice && (
            <VisitPrefillNotice
              lang={lang}
              kind={visitPrefill.kind}
              status={visitPrefill.status}
              maTraCuu={visitPrefill.maTraCuu}
              requestedTime={visitPrefill.requestedTime}
              timeNote={visitPrefill.timeNote}
              targetDate={visitPrefill.targetDate}
              targetTime={visitPrefill.targetTime}
            />
          )}

          {/* Form and Summary Grid */}
          <div
            ref={formGridRef}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start scroll-mb-6"
          >
            {/* Left Column: Form Steps */}
            <div className="lg:col-span-8 space-y-8">
              {/* Step 1: Nhóm Dịch vụ & Thời gian khám */}
              <ServiceTimeStep
                lang={lang}
                formValues={formValues}
                onChange={handleFieldChange}
                errors={formErrors}
                revealRequest={revealRequest}
              />

              {/* Step 2: Nhóm Thông tin Cá nhân Bệnh nhân (+ Người giám hộ nếu < 18 tuổi) */}
              <PatientInfoStep
                lang={lang}
                formValues={formValues}
                onChange={handleFieldChange}
                errors={formErrors}
                isPediatric={isPediatric}
                healthInsurancePreselected={healthInsurancePreselected}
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
