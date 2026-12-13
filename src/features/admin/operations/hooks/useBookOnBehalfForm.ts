import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminBookingService } from "@/services/booking";
import { useCaKhamTheoNgay } from "@/hooks/useBooking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { getApiErrorMessage, mapApiFieldErrors } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";
import { toDateKey } from "@/utils/dateFormatting";
import {
  validateDateOfBirth,
  validateFullName,
  validatePhoneNumber,
} from "@/utils/formValidators";
import { calculateAgeInYears } from "@/features/patient/appointment/appointment.utils";
import type {
  CaLamViecResponse,
  DatLichResponse,
  DatLichThayRequest,
  HoSoBenhNhanQuanTriResponse,
} from "@/types/booking.type";
import type { GioiTinh, QuanHeGiamHo } from "@/types/common.type";

/** The backend asks for a guardian when the patient is under 18 on the exam date. */
export const ADULT_AGE = 18;
export const REASON_MAX = 500;

export interface BookOnBehalfFields {
  hoTen: string;
  soDienThoai: string;
  /** ISO "YYYY-MM-DD" */
  ngaySinh: string;
  gioiTinh: GioiTinh;
  diaChi: string;
  lyDoKham: string;
  giamHoHoTen: string;
  giamHoQuanHe: QuanHeGiamHo | "";
  giamHoSoDienThoai: string;
}

export type BookOnBehalfFieldKey = keyof BookOnBehalfFields | "shift" | "slot";
export type BookOnBehalfErrors = Partial<Record<BookOnBehalfFieldKey, string>>;

const EMPTY_FIELDS: BookOnBehalfFields = {
  hoTen: "",
  soDienThoai: "",
  ngaySinh: "",
  gioiTinh: "NAM",
  diaChi: "",
  lyDoKham: "",
  giamHoHoTen: "",
  giamHoQuanHe: "",
  giamHoSoDienThoai: "",
};

/** Backend `chiTiet[].truong` → the form field that shows the message inline. */
const API_FIELD_MAP: Readonly<Record<string, BookOnBehalfFieldKey>> = {
  idLichLamViec: "shift",
  gioBatDauKhung: "slot",
  "benhNhan.hoTen": "hoTen",
  "benhNhan.soDienThoai": "soDienThoai",
  "benhNhan.ngaySinh": "ngaySinh",
  "benhNhan.gioiTinh": "gioiTinh",
  "benhNhan.diaChi": "diaChi",
  lyDoKham: "lyDoKham",
  "nguoiGiamHo.hoTen": "giamHoHoTen",
  "nguoiGiamHo.quanHe": "giamHoQuanHe",
  "nguoiGiamHo.soDienThoai": "giamHoSoDienThoai",
};

interface UseBookOnBehalfFormOptions {
  isOpen: boolean;
  initialShift?: CaLamViecResponse | null;
  onSuccess?: () => void;
}

/** State, validation and submit of the counter / hotline booking form. */
export function useBookOnBehalfForm({
  isOpen,
  initialShift,
  onSuccess,
}: UseBookOnBehalfFormOptions) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const client = useQueryClient();
  const today = toDateKey(new Date());

  const [pickedDate, setPickedDate] = useState(initialShift?.ngay ?? today);
  const [pickedShiftId, setPickedShiftId] = useState<number | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [fields, setFields] = useState<BookOnBehalfFields>(EMPTY_FIELDS);
  const [errors, setErrors] = useState<BookOnBehalfErrors>({});
  const [banner, setBanner] = useState<{ message: string; details: string[] } | null>(null);
  const [created, setCreated] = useState<DatLichResponse | null>(null);
  /** Existing profile the fields were filled from (display only: the backend matches by phone + name + DOB). */
  const [pickedPatient, setPickedPatient] = useState<HoSoBenhNhanQuanTriResponse | null>(null);

  const shiftsQuery = useQuery({
    queryKey: ["booking", "admin-book-shifts", pickedDate],
    queryFn: () =>
      adminBookingService.getLichLamViecQuanTri({ tuNgay: pickedDate, denNgay: pickedDate }),
    enabled: isOpen && !initialShift,
  });
  const shifts = (shiftsQuery.data?.duLieu ?? []).filter((shift) => shift.trangThai !== "DA_HUY");
  const activeShift =
    initialShift ?? shifts.find((shift) => shift.idLichLamViec === pickedShiftId) ?? null;
  const examDate = activeShift?.ngay ?? pickedDate;

  const slotsQuery = useCaKhamTheoNgay(
    isOpen && activeShift ? { ngay: activeShift.ngay, idBacSi: activeShift.bacSi.id } : undefined,
  );
  const shiftSlots =
    slotsQuery.danhSachCaKham.find((ca) => ca.idLichLamViec === activeShift?.idLichLamViec)
      ?.khungGio ?? [];

  const isMinor =
    !validateDateOfBirth(fields.ngaySinh, lang) &&
    calculateAgeInYears(fields.ngaySinh, examDate) < ADULT_AGE;
  const dirty = (Object.keys(EMPTY_FIELDS) as (keyof BookOnBehalfFields)[]).some(
    (key) => fields[key] !== EMPTY_FIELDS[key],
  );

  const clearError = (...keys: BookOnBehalfFieldKey[]) =>
    setErrors((prev) => {
      const next = { ...prev };
      keys.forEach((key) => delete next[key]);
      return next;
    });

  const setField = <K extends keyof BookOnBehalfFields>(key: K, value: BookOnBehalfFields[K]) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    clearError(key);
  };

  const selectDate = (date: string) => {
    setPickedDate(date);
    setPickedShiftId(null);
    setSlot(null);
    clearError("shift", "slot");
  };

  const selectShift = (id: number | null) => {
    setPickedShiftId(id);
    setSlot(null);
    clearError("shift", "slot");
  };

  /** Fills the patient fields from a profile the admin clicked; they stay editable. Guardian and reason are kept. */
  const fillFromProfile = (profile: HoSoBenhNhanQuanTriResponse) => {
    setPickedPatient(profile);
    setFields((prev) => ({
      ...prev,
      hoTen: profile.hoTen ?? "",
      soDienThoai: profile.soDienThoai ?? "",
      ngaySinh: profile.ngaySinh ?? "",
      gioiTinh: profile.gioiTinh ?? "NAM",
      diaChi: profile.diaChi ?? "",
    }));
    clearError("hoTen", "soDienThoai", "ngaySinh", "gioiTinh", "diaChi");
  };

  const selectSlot = (gioBatDau: string) => {
    setSlot(gioBatDau);
    clearError("slot");
  };

  const validate = (): BookOnBehalfErrors => {
    const required = (value: string, message: string) => (value.trim() ? undefined : message);
    const reason = fields.lyDoKham.trim();
    const result: BookOnBehalfErrors = {
      shift: activeShift ? undefined : vi ? "Vui lòng chọn một ca khám." : "Please select a shift.",
      slot:
        activeShift && !slot
          ? vi ? "Vui lòng chọn khung giờ khám." : "Please select a time slot."
          : undefined,
      hoTen: validateFullName(fields.hoTen, lang) ?? undefined,
      soDienThoai: validatePhoneNumber(fields.soDienThoai, lang) ?? undefined,
      ngaySinh: validateDateOfBirth(fields.ngaySinh, lang) ?? undefined,
      lyDoKham: !reason
        ? vi ? "Nhập lý do khám." : "Enter the reason for the visit."
        : reason.length > REASON_MAX
          ? vi ? `Lý do khám tối đa ${REASON_MAX} ký tự.` : `At most ${REASON_MAX} characters.`
          : undefined,
    };
    if (isMinor) {
      result.giamHoHoTen = validateFullName(fields.giamHoHoTen, lang) ?? undefined;
      result.giamHoQuanHe = required(
        fields.giamHoQuanHe,
        vi ? "Chọn quan hệ với bệnh nhân." : "Select the relationship.",
      );
      result.giamHoSoDienThoai = validatePhoneNumber(fields.giamHoSoDienThoai, lang) ?? undefined;
    }
    (Object.keys(result) as BookOnBehalfFieldKey[]).forEach((key) => {
      if (!result[key]) delete result[key];
    });
    return result;
  };

  const fallback = vi
    ? "Không đặt được lịch. Vui lòng kiểm tra lại thông tin."
    : "Could not book the appointment. Please check the details.";

  const mutation = useMutation({
    mutationFn: async (payload: DatLichThayRequest) => {
      const response = await adminBookingService.datLichThayQuanTri(payload);
      if (!response.thanhCong || !response.duLieu) throw new Error(response.thongDiep || fallback);
      return response.duLieu;
    },
    onSuccess: ({ phieuKham }) => {
      setCreated(phieuKham);
      notifyAuth(
        "success",
        vi ? "Đặt lịch thành công" : "Booking successful",
        vi
          ? `Đã đặt lịch ${phieuKham.maTraCuu} cho ${phieuKham.hoTenBenhNhan}.`
          : `Booked ${phieuKham.maTraCuu} for ${phieuKham.hoTenBenhNhan}.`,
      );
      void client.invalidateQueries({ queryKey: ["booking", "ca-kham"] });
      void client.invalidateQueries({ queryKey: ["booking", "admin-book-shifts"] });
      onSuccess?.();
    },
    onError: (cause) => {
      const { fieldErrors, unmapped } = mapApiFieldErrors(cause, API_FIELD_MAP);
      setErrors((prev) => ({ ...prev, ...fieldErrors }));
      const details = unmapped.map((item) => item.thongDiep);
      if (Object.keys(fieldErrors).length > 0) {
        details.push(
          vi ? "Kiểm tra các ô được đánh dấu đỏ bên dưới." : "Check the fields marked in red below.",
        );
      }
      setBanner({ message: getApiErrorMessage(cause, fallback), details });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setBanner(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0 || !activeShift || !slot) return;
    mutation.mutate({
      idLichLamViec: activeShift.idLichLamViec,
      gioBatDauKhung: slot,
      benhNhan: {
        hoTen: fields.hoTen.trim(),
        ngaySinh: fields.ngaySinh,
        gioiTinh: fields.gioiTinh,
        soDienThoai: fields.soDienThoai.trim(),
        diaChi: fields.diaChi.trim() || null,
      },
      nguoiGiamHo:
        isMinor && fields.giamHoQuanHe
          ? {
              hoTen: fields.giamHoHoTen.trim(),
              quanHe: fields.giamHoQuanHe,
              soDienThoai: fields.giamHoSoDienThoai.trim(),
            }
          : null,
      lyDoKham: fields.lyDoKham.trim(),
      ngonNgu: vi ? "VI" : "EN",
    });
  };

  const reset = () => {
    setFields(EMPTY_FIELDS);
    setErrors({});
    setBanner(null);
    setCreated(null);
    setSlot(null);
    setPickedShiftId(null);
    setPickedPatient(null);
    mutation.reset();
  };

  return {
    today,
    examDate,
    selectDate,
    shifts,
    shiftsQuery,
    activeShift,
    selectShift,
    shiftSlots,
    slotsQuery,
    slot,
    selectSlot,
    fields,
    setField,
    pickedPatient,
    fillFromProfile,
    clearPickedPatient: () => setPickedPatient(null),
    isMinor,
    errors,
    banner,
    created,
    isSubmitting: mutation.isPending,
    dirty,
    submit,
    reset,
  };
}

export type BookOnBehalfForm = ReturnType<typeof useBookOnBehalfForm>;
