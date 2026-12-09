import { useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { patientBookingService } from "@/services/booking";
import {
  useCaKhamTheoNgay,
  useChiTietLichHen,
  useNgayConCho,
  useNgayNghi,
  useQuyTacDatLich,
  useThongTinDatLich,
} from "@/hooks/useBooking";
import type { User } from "@/shared/context/AuthContext";
import type { NguoiThanDaLuuResponse } from "@/types/booking.type";
import type { GioiTinh } from "@/types/common.type";
import type { AppointmentFormValues } from "../appointment.types";
import {
  formatIsoToDob,
  formatSlotRange,
  getUpcomingBookingDays,
  isSameName,
  readServiceTimeParams,
  readVisitPrefillParams,
} from "../appointment.utils";
import type { VisitPrefillKind } from "../appointment.utils";

/**
 * - filled: đã điền đủ ngày + khung giờ
 * - date-error: ngày + giờ được yêu cầu không dùng được nguyên vẹn; để trống ngày và khung, trang hiện lỗi ở ô ngày
 * - no-free-day: (ngày trống gần nhất) bác sĩ không còn ngày trống trong thời gian được đặt trước
 * - slot-unavailable: không tải được ngày / khung giờ trống, hoặc lịch cũ không có bác sĩ
 * - lookup-failed: không tải được lịch hẹn gốc
 */
export type VisitPrefillStatus =
  | "loading"
  | "filled"
  | "date-error"
  | "slot-unavailable"
  | "no-free-day"
  | "lookup-failed";

/** Vì sao ngày được yêu cầu không dùng được; "nearest" khi ngày trống gần nhất là chủ đích (đặt lại lịch, somNhat=1). */
export type VisitPrefillDateNote =
  | "as-requested"
  | "past"
  | "out-of-window"
  | "missing"
  | "day-full"
  | "nearest";

/** Khung giờ so với giờ yêu cầu: không yêu cầu giờ, đúng giờ, giờ đó đã kín, bác sĩ không có khung giờ đó. */
export type VisitPrefillTimeNote = "none" | "as-requested" | "full" | "not-offered";

/** Lỗi hiện ngay ô ngày, cùng chỗ với lỗi kiểm tra khi bấm đặt lịch. */
export interface VisitPrefillFieldError {
  field: "date";
  vi: string;
  en: string;
}

const REASON_MAX_LENGTH = 500;
// Cùng khoảng ngày ServiceTimeStep xin /ngay-con-cho để dùng chung cache
const AVAILABILITY_FETCH_DAYS = 365;

interface VisitSourcePatient {
  laBanThan: boolean;
  hoTen: string;
  ngaySinh: string;
  gioiTinh: GioiTinh;
  soDienThoai: string;
  email: string;
  hoTenNguoiGiamHo: string;
}

/** Lịch hẹn gốc, gộp từ chi tiết của tôi (bệnh nhân) hoặc phiếu khám công khai (khách). */
interface VisitSource {
  maTraCuu: string;
  doctorId: string;
  gioBatDauKhung: string;
  lyDoKham: string;
  ngayTaiKhamDeXuat: string;
  patient: VisitSourcePatient | null;
}

interface PrefillState {
  /** location.key mà lần điền sẵn này thuộc về */
  key: string;
  status: VisitPrefillStatus;
  /** Bước đang chạy: tìm ngày trống gần nhất, chọn khung trong targetDate, hoặc đã xong / dừng */
  step: "nearest-day" | "slot" | "done";
  /** Đặt lại lịch (hoặc somNhat=1, không có ngay): ngày trống gần nhất, khung trống sớm nhất */
  nearestMode: boolean;
  maTraCuu: string;
  doctorId: string;
  /** Ngày được yêu cầu (ngay trên URL, hoặc ngày tái khám đề xuất), "" khi không có */
  requestedDate: string;
  /** Giờ được yêu cầu HH:mm, "" khi không có */
  requestedTime: string;
  dateNote: VisitPrefillDateNote;
  timeNote: VisitPrefillTimeNote;
  /** Ngày đang thử / đã điền */
  targetDate: string;
  /** Giờ đã điền HH:mm */
  targetTime: string;
  /** Ngày trống gần nhất đã thử mà không còn khung trống */
  excludedDays: string[];
  filledSlotId: string;
}

const EMPTY_SLOT = {
  slotId: "",
  slotTime: "",
  gioBatDauKhung: "",
  idLichLamViec: undefined,
} satisfies Partial<AppointmentFormValues>;

const toDateKey = (date: dayjs.Dayjs) => date.format("YYYY-MM-DD");
const todayKey = () => toDateKey(dayjs());
// Cùng ngày mặc định của trang đặt lịch: ngày mai
const defaultBookingDate = () => {
  const days = getUpcomingBookingDays(2);
  return days[1]?.dateStr || days[0]?.dateStr || "";
};

// Lý do lưu cho phòng khám nên luôn bằng tiếng Việt
function buildReason(kind: VisitPrefillKind, source: VisitSource): string {
  const text =
    kind === "followup"
      ? `Tái khám theo phiếu ${source.maTraCuu}`
      : `Đặt lại lịch đã lỡ (${source.maTraCuu})${source.lyDoKham ? `: ${source.lyDoKham}` : ""}`;
  return text.slice(0, REASON_MAX_LENGTH);
}

// Người khám không phải chủ tài khoản: ưu tiên người thân đã lưu cùng họ tên + ngày sinh, không có thì lấy theo lịch cũ
function relativePatientFields(
  patient: VisitSourcePatient,
  relatives: NguoiThanDaLuuResponse[],
  prev: AppointmentFormValues,
): Partial<AppointmentFormValues> {
  const relative = relatives.find(
    (r) => isSameName(r.hoTen, patient.hoTen) && r.ngaySinh === patient.ngaySinh,
  );
  if (relative) {
    const guardian = relative.nguoiGiamHo;
    return {
      patientName: relative.hoTen,
      patientDob: relative.ngaySinh,
      childDob: relative.ngaySinh,
      patientGender: relative.gioiTinh,
      childGender: relative.gioiTinh,
      patientPhone: relative.soDienThoai || "",
      patientEmail: relative.email || patient.email || prev.patientEmail,
      patientAddress: relative.diaChi ?? "",
      ...(guardian
        ? {
            guardianName: guardian.hoTen,
            guardianPhone: guardian.soDienThoai,
            guardianRelationship: guardian.quanHe,
          }
        : {}),
    };
  }
  return {
    patientName: patient.hoTen,
    patientDob: patient.ngaySinh,
    childDob: patient.ngaySinh,
    patientGender: patient.gioiTinh,
    childGender: patient.gioiTinh,
    patientPhone: patient.soDienThoai,
    patientEmail: patient.email || prev.patientEmail,
    patientAddress: "",
    ...(patient.hoTenNguoiGiamHo ? { guardianName: patient.hoTenNguoiGiamHo } : {}),
  };
}

// Lỗi ở ô ngày khi ngày + giờ được yêu cầu không dùng được (cùng chỗ, cùng kiểu với lỗi "chưa chọn ngày" khi bấm đặt lịch)
function buildFieldError(state: PrefillState, kind: VisitPrefillKind): VisitPrefillFieldError | null {
  if (state.status !== "date-error") return null;
  const date = formatIsoToDob(state.requestedDate);
  const time = state.requestedTime;
  if (state.dateNote === "missing") {
    return {
      field: "date",
      vi: "Lượt khám không có ngày tái khám đề xuất, vui lòng chọn ngày khám.",
      en: "This visit has no recommended follow-up date. Please choose a date.",
    };
  }
  // Ngày được nhưng giờ cũ đã kín hoặc bác sĩ không có khung giờ đó
  if (state.dateNote === "as-requested") {
    return {
      field: "date",
      vi: `Bác sĩ không còn khung giờ trống lúc ${time} ngày ${date}, vui lòng chọn ngày khám.`,
      en: `The doctor has no free slot at ${time} on ${date}. Please choose a date.`,
    };
  }
  return kind === "followup"
    ? {
        field: "date",
        vi: `Ngày tái khám đề xuất (${date}) không còn đặt được, vui lòng chọn ngày khám.`,
        en: `The recommended follow-up date (${date}) is no longer available. Please choose a date.`,
      }
    : {
        field: "date",
        vi: `Ngày ${date} không còn đặt được, vui lòng chọn ngày khám.`,
        en: `${date} is no longer available. Please choose a date.`,
      };
}

interface UseVisitPrefillParams {
  search: string;
  locationKey: string;
  user: Pick<User, "role"> | null;
  isLoadingSession: boolean;
  formValues: AppointmentFormValues;
  setFormValues: Dispatch<SetStateAction<AppointmentFormValues>>;
}

/**
 * Điền sẵn trang đặt lịch từ link ?followup=<maPhieuKham> (tái khám) hoặc ?rebook=<maPhieuKham> (đặt lại lịch
 * không đến): bác sĩ, ngày, khung giờ, người khám, lý do. Tham số URL tường minh (idBacSi, idChuyenKhoa, ngay,
 * gio, gioBatDauKhung) thắng dữ liệu của lịch cũ.
 *
 * - Tái khám (ngày cố định: ngay, không thì ngày tái khám đề xuất): chỉ khi ngày còn đặt được và đúng giờ còn trống
 *   mới điền. Ngày không có / đã qua / quá thời gian được đặt trước / không còn khung trống, hoặc giờ đó kín / không
 *   có: không tự chọn ngày khác, để trống ngày và khung, trả date-error để trang báo lỗi ở ô ngày.
 * - Đặt lại lịch (hoặc somNhat=1 không có ngay): ngày trống gần nhất của bác sĩ, đúng giờ yêu cầu nếu trống, không thì
 *   khung trống sớm nhất; bác sĩ không còn ngày trống thì no-free-day.
 */
export function useVisitPrefill({
  search,
  locationKey,
  user,
  isLoadingSession,
  formValues,
  setFormValues,
}: UseVisitPrefillParams) {
  const params = useMemo(() => readVisitPrefillParams(search), [search]);
  const urlService = useMemo(() => readServiceTimeParams(search), [search]);
  const maPhieuKham = params?.maPhieuKham;
  const isPatient = user?.role === "patient";

  // 1. Lịch hẹn gốc: bệnh nhân đọc chi tiết của mình; khách, nhân viên hoặc khi lỗi thì đọc phiếu khám công khai
  const patientLookup = useChiTietLichHen(isPatient ? maPhieuKham : undefined);
  const patientLookupFailed =
    isPatient &&
    (patientLookup.isError || (patientLookup.isSuccess && !patientLookup.chiTiet));
  const publicLookupEnabled =
    Boolean(maPhieuKham) && !isLoadingSession && (!isPatient || patientLookupFailed);
  const publicLookup = useQuery({
    queryKey: ["booking", "phieu-kham", maPhieuKham],
    queryFn: () => patientBookingService.traCuuPhieuKham(maPhieuKham!),
    enabled: publicLookupEnabled,
  });
  const lookupFailed =
    publicLookupEnabled &&
    (publicLookup.isError || (publicLookup.isSuccess && !publicLookup.data?.duLieu));

  const source = useMemo<VisitSource | null>(() => {
    const detail = isPatient ? patientLookup.chiTiet : null;
    if (detail) {
      const lichHen = detail.lichHen;
      return {
        maTraCuu: lichHen.maTraCuu,
        doctorId: lichHen.bacSi?.id ? String(lichHen.bacSi.id) : "",
        gioBatDauKhung: lichHen.gioBatDauKhung,
        lyDoKham: lichHen.lyDoKham?.trim() ?? "",
        ngayTaiKhamDeXuat: detail.ketQua?.ngayTaiKhamDeXuat ?? "",
        patient: {
          laBanThan: lichHen.laBanThan,
          hoTen: lichHen.hoTenBenhNhan,
          ngaySinh: detail.ngaySinhBenhNhan,
          gioiTinh: detail.gioiTinhBenhNhan,
          soDienThoai: detail.soDienThoaiLienHe ?? "",
          email: detail.emailLienHe ?? "",
          hoTenNguoiGiamHo: lichHen.hoTenNguoiGiamHo ?? "",
        },
      };
    }
    const slip = publicLookupEnabled ? publicLookup.data?.duLieu : null;
    if (!slip) return null;
    return {
      maTraCuu: slip.maTraCuu,
      doctorId: slip.bacSi?.id ? String(slip.bacSi.id) : "",
      gioBatDauKhung: slip.gioBatDauKhung,
      lyDoKham: slip.lyDoKham?.trim() ?? "",
      ngayTaiKhamDeXuat: "",
      patient: null,
    };
  }, [isPatient, patientLookup.chiTiet, publicLookupEnabled, publicLookup.data]);

  const { thongTin: bookingInfo, isError: bookingInfoError } = useThongTinDatLich(isPatient);
  const { quyTac, isError: quyTacError } = useQuyTacDatLich();

  const [state, setState] = useState<PrefillState | null>(null);
  const appliedKeyRef = useRef<string | null>(null);
  const current = params && state?.key === locationKey ? state : null;
  const today = todayKey();
  const windowEnd = quyTac
    ? toDateKey(dayjs(today).add(quyTac.soNgayDatTruocToiDa, "day"))
    : "";

  // 2. Áp một lần cho mỗi location.key: bác sĩ, ngày cần thử, lý do, người khám
  useEffect(() => {
    if (!params || appliedKeyRef.current === locationKey) return;
    const base: Omit<PrefillState, "status" | "step"> = {
      key: locationKey,
      nearestMode: false,
      maTraCuu: "",
      doctorId: "",
      requestedDate: "",
      requestedTime: "",
      dateNote: "as-requested",
      timeNote: "none",
      targetDate: "",
      targetTime: "",
      excludedDays: [],
      filledSlotId: "",
    };
    if (lookupFailed) {
      appliedKeyRef.current = locationKey;
      setState({ ...base, status: "lookup-failed", step: "done" });
      return;
    }
    if (!source) return;
    const needsRelatives = Boolean(source.patient && !source.patient.laBanThan);
    if (needsRelatives && !bookingInfo && !bookingInfoError) return;
    if (!quyTac && !quyTacError) return;
    appliedKeyRef.current = locationKey;

    const doctorId = urlService?.doctorId || source.doctorId;
    const urlSlot = urlService?.gioBatDauKhung || "";
    const nearestMode = params.nearestDay && !params.date;
    // Ngày được yêu cầu: ngay trên URL, không thì (tái khám, không somNhat) ngày tái khám đề xuất
    const requestedDate =
      params.date ||
      (params.kind === "followup" && !params.nearestDay ? source.ngayTaiKhamDeXuat : "");
    const requestedTime =
      params.preferredTime ||
      (params.kind === "followup" && source.gioBatDauKhung
        ? formatSlotRange(source.gioBatDauKhung)
        : "");
    const dateNote: VisitPrefillDateNote = nearestMode
      ? "nearest"
      : !requestedDate
        ? "missing"
        : requestedDate < today
          ? "past"
          : windowEnd && requestedDate > windowEnd
            ? "out-of-window"
            : "as-requested";

    const status: VisitPrefillStatus = urlSlot
      ? "filled"
      : !doctorId
        ? "slot-unavailable"
        : dateNote === "as-requested" || dateNote === "nearest"
          ? "loading"
          : "date-error";
    const step: PrefillState["step"] =
      status !== "loading" ? "done" : nearestMode ? "nearest-day" : "slot";

    setFormValues((prev) => {
      const next = { ...prev };
      if (!urlService?.doctorId && source.doctorId) {
        next.doctorId = source.doctorId;
        // Chuyên khoa để trống: effect chi tiết bác sĩ của trang tự điền
        next.specialtyId =
          prev.doctorId === source.doctorId ? prev.specialtyId : urlService?.specialtyId || "";
      }
      if (!urlSlot) {
        if (status === "date-error") next.date = "";
        else if (dateNote === "as-requested") next.date = requestedDate;
        else if (prev.date < today) next.date = defaultBookingDate();
        if (next.date !== prev.date || next.doctorId !== prev.doctorId) {
          Object.assign(next, EMPTY_SLOT);
        }
      }
      if (!prev.reason.trim()) next.reason = buildReason(params.kind, source);
      if (source.patient && !source.patient.laBanThan) {
        Object.assign(
          next,
          relativePatientFields(source.patient, bookingInfo?.nguoiThan ?? [], prev),
        );
      }
      return next;
    });
    setState({
      ...base,
      status,
      step,
      nearestMode,
      maTraCuu: source.maTraCuu,
      doctorId,
      requestedDate,
      requestedTime,
      dateNote,
      targetDate: urlSlot ? params.date : dateNote === "as-requested" ? requestedDate : "",
      targetTime: urlSlot ? formatSlotRange(urlSlot) : "",
      filledSlotId: urlSlot ? (urlService?.slotId ?? "") : "",
    });
  }, [
    params,
    locationKey,
    lookupFailed,
    source,
    bookingInfo,
    bookingInfoError,
    quyTac,
    quyTacError,
    urlService,
    today,
    windowEnd,
    setFormValues,
  ]);

  // 3. Ngày trống gần nhất của bác sĩ (chỉ đặt lại lịch / somNhat=1)
  const nearestDayDoctorId =
    current?.status === "loading" && current.step === "nearest-day" ? Number(current.doctorId) : 0;
  const {
    danhSachNgay: freeDays,
    isSuccess: freeDaysLoaded,
    isError: freeDaysError,
  } = useNgayConCho(
    nearestDayDoctorId
      ? {
          tuNgay: today,
          denNgay: toDateKey(dayjs(today).add(AVAILABILITY_FETCH_DAYS, "day")),
          idBacSi: nearestDayDoctorId,
        }
      : undefined,
  );
  const {
    danhSachNgayNghi: holidays,
    isSuccess: holidaysLoaded,
    isError: holidaysError,
  } = useNgayNghi(
    nearestDayDoctorId
      ? {
          tuNgay: today,
          denNgay: toDateKey(
            dayjs(today).add(Math.min(quyTac?.soNgayDatTruocToiDa ?? 365, 365), "day"),
          ),
        }
      : undefined,
  );

  useEffect(() => {
    if (!nearestDayDoctorId || !current) return;
    if (formValues.doctorId !== String(nearestDayDoctorId)) {
      // Người dùng đã đổi bác sĩ: dừng điền sẵn
      setState((prev) => prev && { ...prev, step: "done" });
      return;
    }
    if (freeDaysError) {
      setState((prev) => prev && { ...prev, status: "slot-unavailable", step: "done" });
      return;
    }
    if (!freeDaysLoaded || (!holidaysLoaded && !holidaysError)) return;
    const holidaySet = new Set(holidays.map((holiday) => holiday.ngay));
    const day = freeDays
      .filter(
        (d) =>
          d.ngay >= today &&
          d.soChoConLai > 0 &&
          !holidaySet.has(d.ngay) &&
          !current.excludedDays.includes(d.ngay) &&
          (!windowEnd || d.ngay <= windowEnd),
      )
      .map((d) => d.ngay)
      .sort()[0];
    if (!day) {
      setState((prev) => prev && { ...prev, status: "no-free-day", step: "done" });
      return;
    }
    setFormValues((prev) => (prev.date === day ? prev : { ...prev, date: day, ...EMPTY_SLOT }));
    setState((prev) => prev && { ...prev, targetDate: day, step: "slot" });
  }, [
    nearestDayDoctorId,
    current,
    formValues.doctorId,
    freeDays,
    freeDaysLoaded,
    freeDaysError,
    holidays,
    holidaysLoaded,
    holidaysError,
    today,
    windowEnd,
    setFormValues,
  ]);

  // 4. Khung giờ thật của bác sĩ ngày đó; khoá truy vấn chỉ gồm ngay + idBacSi như ServiceTimeStep
  const slotLookup =
    current?.status === "loading" && current.step === "slot" && current.targetDate
      ? { ngay: current.targetDate, idBacSi: Number(current.doctorId) }
      : undefined;
  const {
    danhSachCaKham,
    isSuccess: shiftsLoaded,
    isError: shiftsError,
  } = useCaKhamTheoNgay(slotLookup);

  useEffect(() => {
    if (!slotLookup || !current) return;
    const userTookOver =
      formValues.date !== current.targetDate ||
      formValues.doctorId !== current.doctorId ||
      Boolean(formValues.slotId);
    if (userTookOver) {
      setState((prev) => prev && { ...prev, step: "done" });
      return;
    }
    if (shiftsError) {
      setState((prev) => prev && { ...prev, status: "slot-unavailable", step: "done" });
      return;
    }
    if (!shiftsLoaded) return;

    const slots = danhSachCaKham
      .flatMap((ca) => (ca.khungGio ?? []).map((kg) => ({ ca, kg })))
      .sort((a, b) => a.kg.gioBatDau.localeCompare(b.kg.gioBatDau));
    const isFree = ({ kg }: (typeof slots)[number]) => !kg.hetCho && kg.soChoConLai > 0;
    const atRequestedTime = (slot: (typeof slots)[number]) =>
      Boolean(current.requestedTime) &&
      formatSlotRange(slot.kg.gioBatDau) === current.requestedTime;
    const timeMissNote: VisitPrefillTimeNote = slots.some(atRequestedTime) ? "full" : "not-offered";
    const atTime = slots.find((slot) => atRequestedTime(slot) && isFree(slot));
    const earliest = slots.find(isFree);

    if (!earliest) {
      if (current.nearestMode) {
        // Ngày trống gần nhất mà hết khung (vd. hôm nay đã quá giờ đặt trước): bỏ ngày này, tìm ngày kế tiếp
        const failedDay = current.targetDate;
        setState(
          (prev) =>
            prev && { ...prev, step: "nearest-day", excludedDays: [...prev.excludedDays, failedDay] },
        );
      } else {
        // Ngày được yêu cầu không có ca / hết khung trống: để trống ngày, báo lỗi ở ô ngày
        setFormValues((prev) => ({ ...prev, date: "", ...EMPTY_SLOT }));
        setState(
          (prev) => prev && { ...prev, status: "date-error", step: "done", dateNote: "day-full" },
        );
      }
      return;
    }
    if (!atTime && current.requestedTime && !current.nearestMode) {
      // Giờ cũ đã kín hoặc không có: không tự chọn gì, để trống ngày, báo lỗi ở ô ngày
      setFormValues((prev) => ({ ...prev, date: "", ...EMPTY_SLOT }));
      setState(
        (prev) => prev && { ...prev, status: "date-error", step: "done", timeNote: timeMissNote },
      );
      return;
    }
    const { ca, kg } = atTime ?? earliest;
    const slotId = `${ca.idLichLamViec}-${kg.gioBatDau}`;
    const filledTime = formatSlotRange(kg.gioBatDau);
    const timeNote: VisitPrefillTimeNote = !current.requestedTime
      ? "none"
      : atTime
        ? "as-requested"
        : timeMissNote;
    setFormValues((prev) => ({
      ...prev,
      slotId,
      slotTime: formatSlotRange(kg.gioBatDau, kg.gioKetThuc),
      gioBatDauKhung: kg.gioBatDau,
      idLichLamViec: ca.idLichLamViec,
    }));
    setState(
      (prev) =>
        prev && {
          ...prev,
          status: "filled",
          step: "done",
          targetTime: filledTime,
          timeNote,
          filledSlotId: slotId,
        },
    );
  }, [
    slotLookup,
    current,
    formValues.date,
    formValues.doctorId,
    formValues.slotId,
    shiftsError,
    shiftsLoaded,
    danhSachCaKham,
    setFormValues,
  ]);

  const status: VisitPrefillStatus = current?.status ?? "loading";
  const fieldError = current && params ? buildFieldError(current, params.kind) : null;
  // Ghi chú chỉ còn đúng khi khung đã điền còn nguyên; ghi chú dự phòng ẩn khi người dùng đã tự chọn khung.
  // date-error / slot-error không có ghi chú: lỗi ngay ô ngày / khung giờ đã nói đủ.
  const showNotice =
    Boolean(params) &&
    status !== "loading" &&
    !fieldError &&
    (status === "filled"
      ? formValues.slotId === current?.filledSlotId
      : !formValues.slotId);

  return {
    active: Boolean(params),
    showNotice,
    fieldError,
    kind: params?.kind ?? "followup",
    status,
    maTraCuu: current?.maTraCuu ?? "",
    requestedTime: current?.requestedTime ?? "",
    timeNote: current?.timeNote ?? "none",
    targetDate: current?.targetDate ?? "",
    targetTime: current?.targetTime ?? "",
  };
}
