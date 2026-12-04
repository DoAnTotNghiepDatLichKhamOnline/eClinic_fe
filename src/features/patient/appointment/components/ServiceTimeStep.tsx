import { useEffect, useMemo, useRef, useState } from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";
import {
  Calendar,
  Clock,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CalendarX,
} from "lucide-react";
import type { Lang } from "@/types/i18n";
import type { AppointmentFormValues } from "../appointment.types";
import {
  getUpcomingBookingDays,
  getSpecialtyIcon,
  isSpecialtyPediatric,
  formatSlotRange,
} from "../appointment.utils";
import {
  SPECIALTY_TABS,
  matchesTab,
  getPopularSpecialties,
  findGeneralInternal,
  type SpecialtyTab,
} from "../specialtyGroups";
import { useDanhSachChuyenKhoa, useDanhSachBacSi } from "@/hooks/useCatalog";
import { AvatarImage } from "@/shared/components/ui/AvatarImage";
import {
  useCaKhamTheoNgay,
  useKhungGioGop,
  useKhungGioNhieuNgay,
  useNgayConCho,
  useNgayNghi,
  useNgaySomNhat,
  useQuyTacDatLich,
} from "@/hooks/useBooking";

interface ServiceTimeStepProps {
  lang: Lang;
  formValues: AppointmentFormValues;
  onChange: (field: keyof AppointmentFormValues, value: any) => void;
  errors?: Partial<Record<keyof AppointmentFormValues, string>>;
  // Tăng lên mỗi lần trang cha muốn cuộn lại bước này vào tầm nhìn
  revealRequest?: number;
}

function dateToKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function ServiceTimeStep({
  lang,
  formValues,
  onChange,
  errors = {},
  revealRequest = 0,
}: ServiceTimeStepProps) {
  const upcomingDays = useMemo(() => getUpcomingBookingDays(7), []);
  const [holidayError, setHolidayError] = useState("");

  // 1. Fetch danh sách chuyên khoa từ API catalog-service (v2: tải tối đa 100 chuyên khoa)
  const {
    danhSach: danhSachChuyenKhoa,
    isLoading: loadingChuyenKhoa,
    isError: chuyenKhoaError,
    refetch: refetchChuyenKhoa,
  } = useDanhSachChuyenKhoa({ kichThuoc: 100 });

  const [specialtyTab, setSpecialtyTab] = useState<SpecialtyTab>("POPULAR");

  const countsByTab = useMemo(() => {
    return {
      POPULAR: Math.min(8, danhSachChuyenKhoa.length),
      ALL: danhSachChuyenKhoa.length,
      NOI: danhSachChuyenKhoa.filter((s) => matchesTab(s.tenChuyenKhoa, "NOI")).length,
      NGOAI: danhSachChuyenKhoa.filter((s) => matchesTab(s.tenChuyenKhoa, "NGOAI")).length,
      ME_BE: danhSachChuyenKhoa.filter((s) => matchesTab(s.tenChuyenKhoa, "ME_BE")).length,
    };
  }, [danhSachChuyenKhoa]);

  const displayedSpecialties = useMemo(() => {
    if (specialtyTab === "POPULAR") {
      return getPopularSpecialties(danhSachChuyenKhoa, 8);
    }
    if (specialtyTab === "ALL") {
      return danhSachChuyenKhoa;
    }
    return danhSachChuyenKhoa.filter((s) => matchesTab(s.tenChuyenKhoa, specialtyTab));
  }, [danhSachChuyenKhoa, specialtyTab]);

  // Chuyên khoa đã chọn (chọn sẵn từ link bác sĩ, chatbot...) nằm ngoài tab đang xem:
  // mở tab "Tất cả" rồi cuộn tới thẻ đó, mỗi lần đổi chuyên khoa chỉ làm 1 lần.
  const selectedCardRef = useRef<HTMLButtonElement | null>(null);
  const shownSpecialtyRef = useRef("");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const handledRevealRef = useRef(revealRequest);
  const skipCardScrollRef = useRef(false);

  // Trang cha yêu cầu hiện lại bước này (vừa áp gợi ý chatbot): cuộn tới đầu bước, kiểm tra lại tab
  // chuyên khoa kể cả khi chuyên khoa không đổi, và bỏ cuộn tới thẻ ở lần này để 2 lần cuộn không triệt nhau.
  // Khai báo trước effect chuyên khoa để chạy trước nó trong cùng một lần commit.
  useEffect(() => {
    if (revealRequest === handledRevealRef.current) return;
    handledRevealRef.current = revealRequest;
    shownSpecialtyRef.current = "";
    skipCardScrollRef.current = true;
    rootRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [revealRequest]);

  useEffect(() => {
    const id = formValues.specialtyId;
    if (!id || shownSpecialtyRef.current === id) return;
    if (!danhSachChuyenKhoa.some((s) => String(s.id) === id)) return;
    if (!displayedSpecialties.some((s) => String(s.id) === id)) {
      // Thẻ có thể nằm sâu trong lưới "Tất cả": lần chạy sau vẫn cuộn tới thẻ
      skipCardScrollRef.current = false;
      setSpecialtyTab("ALL");
      return;
    }
    shownSpecialtyRef.current = id;
    if (skipCardScrollRef.current) {
      skipCardScrollRef.current = false;
      return;
    }
    selectedCardRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [formValues.specialtyId, danhSachChuyenKhoa, displayedSpecialties]);

  const generalInternal = useMemo(() => {
    return findGeneralInternal(danhSachChuyenKhoa);
  }, [danhSachChuyenKhoa]);

  // 2. Fetch danh sách bác sĩ thuộc chuyên khoa đã chọn
  const idChuyenKhoaNum = formValues.specialtyId
    ? Number(formValues.specialtyId)
    : undefined;

  const {
    danhSach: danhSachBacSi,
    isLoading: loadingBacSi,
    isError: bacSiError,
    refetch: refetchBacSi,
  } = useDanhSachBacSi(
    idChuyenKhoaNum && !isNaN(idChuyenKhoaNum)
      ? { idChuyenKhoa: idChuyenKhoaNum, kichThuoc: 50 }
      : { kichThuoc: 50 },
  );

  // 3. Fetch khung giờ khám từ API booking-service
  const idBacSiNum = formValues.doctorId
    ? Number(formValues.doctorId)
    : undefined;
  const dateRange = {
    tuNgay: upcomingDays[0].dateStr,
    denNgay: upcomingDays[upcomingDays.length - 1].dateStr,
  };
  const availabilityParams =
    idBacSiNum || idChuyenKhoaNum
      ? {
          ...dateRange,
          idBacSi: idBacSiNum,
          idChuyenKhoa: idBacSiNum ? undefined : idChuyenKhoaNum,
        }
      : undefined;
  const isDateInQuickRange =
    Boolean(formValues.date) &&
    formValues.date >= dateRange.tuNgay &&
    formValues.date <= dateRange.denNgay;
  const {
    danhSachNgay: availableDays,
    isError: availabilityError,
    isSuccess: availabilityLoaded,
  } = useNgayConCho(availabilityParams);
  const { quyTac, isError: policyError } = useQuyTacDatLich();
  const holidayRangeEnd = new Date(`${dateRange.tuNgay}T00:00:00`);
  holidayRangeEnd.setDate(
    holidayRangeEnd.getDate() +
      Math.min(quyTac?.soNgayDatTruocToiDa ?? 365, 365),
  );
  const {
    danhSachNgayNghi,
    isError: holidaysError,
  } = useNgayNghi({
    tuNgay: dateRange.tuNgay,
    denNgay: dateToKey(holidayRangeEnd),
  });
  const {
    danhSachNgay: earliestDates,
    isError: earliestDateError,
  } = useNgaySomNhat(idChuyenKhoaNum);
  const earliestDate = earliestDates
    .filter((date) => !idBacSiNum || date.idBacSi === idBacSiNum)
    .map((date) => date.ngay)
    .sort()[0];
  const availableDates = new Map(
    availableDays.map((day) => [day.ngay, day.soChoConLai]),
  );
  const holidays = new Map(
    danhSachNgayNghi.map((holiday) => [holiday.ngay, holiday.lyDo]),
  );
  // API trả mọi ngày có ca (kể cả hết chỗ); ngày không có trong danh sách là không có ca.
  // Chỉ ẩn khi đã tải được số chỗ, để lỗi API không làm mất cả hàng ngày.
  const availabilityKnown = Boolean(availabilityParams) && availabilityLoaded;
  // Đổi bác sĩ/chuyên khoa: chờ số chỗ mới thay vì hiện tạm cả 7 ngày rồi mới lọc (bị chớp)
  const availabilityLoading =
    Boolean(availabilityParams) && !availabilityLoaded && !availabilityError;
  const hasOpenSlots = (dateStr: string) =>
    !holidays.has(dateStr) && (availableDates.get(dateStr) ?? 0) > 0;
  const quickDays = availabilityKnown
    ? upcomingDays.filter(
        (day) => day.dateStr === formValues.date || hasOpenSlots(day.dateStr),
      )
    : upcomingDays;

  const {
    danhSachCaKham: caKhamNhieuNgay,
    isLoading: loadingCaKhamNhieuNgay,
    isError: caKhamNhieuNgayError,
    refetch: refetchCaKhamNhieuNgay,
  } = useKhungGioNhieuNgay(
    idBacSiNum && isDateInQuickRange
      ? { idBacSi: idBacSiNum, ...dateRange }
      : undefined,
  );
  const {
    danhSachCaKham: caKhamTheoNgay,
    isLoading: loadingCaKhamTheoNgay,
    isError: caKhamTheoNgayError,
    refetch: refetchCaKhamTheoNgay,
  } = useCaKhamTheoNgay(
    formValues.date && idBacSiNum && !isDateInQuickRange
      ? { ngay: formValues.date, idBacSi: idBacSiNum }
      : undefined,
  );
  const danhSachCaKham = isDateInQuickRange
    ? caKhamNhieuNgay.filter((ca) => ca.ngay === formValues.date)
    : caKhamTheoNgay;

  // Khi chọn "Bác sĩ bất kỳ" -> Khung giờ gộp theo chuyên khoa
  const {
    danhSachKhungGio: danhSachKhungGioGop,
    isLoading: loadingKhungGioGop,
    isError: khungGioGopError,
    refetch: refetchKhungGioGop,
  } = useKhungGioGop(
    formValues.date && idChuyenKhoaNum && !idBacSiNum
      ? { idChuyenKhoa: idChuyenKhoaNum, ngay: formValues.date }
      : undefined,
  );

  const loadingSlots = idBacSiNum
    ? isDateInQuickRange
      ? loadingCaKhamNhieuNgay
      : loadingCaKhamTheoNgay
    : loadingKhungGioGop;
  const slotsError = idBacSiNum
    ? isDateInQuickRange
      ? caKhamNhieuNgayError
      : caKhamTheoNgayError
    : khungGioGopError;
  const refetchSlots = idBacSiNum
    ? isDateInQuickRange
      ? refetchCaKhamNhieuNgay
      : refetchCaKhamTheoNgay
    : refetchKhungGioGop;

  // Flattened slots list
  interface UnifiedSlot {
    key: string;
    idLichLamViec?: number;
    gioBatDau: string;
    gioKetThuc: string;
    timeLabel: string;
    soChoConLai: number;
    hetCho: boolean;
    isMorning: boolean;
    roomName?: string;
    tongSoCho: number;
  }

  const allSlots: UnifiedSlot[] = useMemo(() => {
    if (idBacSiNum) {
      const list: UnifiedSlot[] = [];
      danhSachCaKham.forEach((ca) => {
        ca.khungGio?.forEach((kg) => {
          const hour = kg.gioBatDau.includes("T")
            ? parseInt(kg.gioBatDau.split("T")[1].slice(0, 2), 10)
            : parseInt(kg.gioBatDau.slice(0, 2), 10);
          list.push({
            key: `${ca.idLichLamViec}-${kg.gioBatDau}`,
            idLichLamViec: ca.idLichLamViec,
            gioBatDau: kg.gioBatDau,
            gioKetThuc: kg.gioKetThuc,
            timeLabel: formatSlotRange(kg.gioBatDau, kg.gioKetThuc),
            soChoConLai: kg.soChoConLai,
            tongSoCho: kg.tongSoCho,
            hetCho: kg.hetCho || kg.soChoConLai <= 0,
            isMorning: isNaN(hour) ? true : hour < 12,
            roomName: ca.phongKham?.tenPhong,
          });
        });
      });
      return list;
    }

    // Trường hợp bác sĩ bất kỳ (khung giờ gộp)
    return danhSachKhungGioGop.map((kg) => {
      const hour = kg.gioBatDau.includes("T")
        ? parseInt(kg.gioBatDau.split("T")[1].slice(0, 2), 10)
        : parseInt(kg.gioBatDau.slice(0, 2), 10);
      return {
        key: `gop-${kg.gioBatDau}`,
        gioBatDau: kg.gioBatDau,
        gioKetThuc: kg.gioKetThuc,
        timeLabel: formatSlotRange(kg.gioBatDau, kg.gioKetThuc),
        soChoConLai: kg.soChoConLai,
        tongSoCho: kg.tongSoCho,
        hetCho: kg.hetCho || kg.soChoConLai <= 0,
        isMorning: isNaN(hour) ? true : hour < 12,
      };
    });
  }, [idBacSiNum, danhSachCaKham, danhSachKhungGioGop]);

  const morningSlots = useMemo(
    () => allSlots.filter((s) => s.isMorning),
    [allSlots],
  );

  const afternoonSlots = useMemo(
    () => allSlots.filter((s) => !s.isMorning),
    [allSlots],
  );

  const selectedSpecialty = danhSachChuyenKhoa.find(
    (s) => String(s.id) === formValues.specialtyId,
  );
  const isPediatric = isSpecialtyPediatric(selectedSpecialty?.tenChuyenKhoa);

  return (
    <div ref={rootRef} className="space-y-8 scroll-mt-24">
      {/* 1. CHUYÊN KHOA (BẮT BUỘC) */}
      <section
        className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm transition-all hover:border-slate-300"
        data-tour="appointment-specialty"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 text-navy font-bold text-sm">
              1
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>
                  {lang === "vi" ? "Chuyên khoa khám" : "Medical Specialty"}
                </span>
                <span className="text-rose-500 font-bold">*</span>
              </h2>
              <p className="text-xs text-slate-500">
                {lang === "vi"
                  ? "Chọn chuyên khoa bạn hoặc người thân cần thăm khám"
                  : "Select the specialty needed for consultation"}
              </p>
            </div>
          </div>

          {formValues.specialtyId && (
            <span
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200 max-w-[55%]"
              title={selectedSpecialty?.tenChuyenKhoa}
            >
              <CheckCircle2 size={13} className="shrink-0" />
              <span className="truncate">
                {lang === "vi" ? "Đã chọn" : "Selected"}
                {selectedSpecialty ? `: ${selectedSpecialty.tenChuyenKhoa}` : ""}
              </span>
            </span>
          )}
        </div>

        {errors.specialtyId && (
          <p className="text-xs text-rose-600 font-medium mb-3 flex items-center gap-1">
            <AlertCircle size={14} />
            {errors.specialtyId}
          </p>
        )}

        {chuyenKhoaError && (
          <div
            role="alert"
            className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            <span>
              {lang === "vi"
                ? "Không thể tải danh sách chuyên khoa."
                : "Could not load specialties."}
            </span>
            <button
              type="button"
              onClick={() => void refetchChuyenKhoa()}
              className="font-semibold underline"
            >
              {lang === "vi" ? "Thử lại" : "Retry"}
            </button>
          </div>
        )}

        {loadingChuyenKhoa ? (
          <div className="flex items-center justify-center py-10 gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-navy" />
            <span>
              {lang === "vi"
                ? "Đang tải danh sách chuyên khoa..."
                : "Loading specialties..."}
            </span>
          </div>
        ) : danhSachChuyenKhoa.length === 0 ? (
          chuyenKhoaError ? null : (
            <div className="py-8 text-center text-sm text-slate-500">
              {lang === "vi"
                ? "Hiện chưa có chuyên khoa để đặt lịch."
                : "No specialties are currently available."}
            </div>
          )
        ) : (
          <div className="space-y-3">
            {/* Pill Tabs phân nhóm chuyên khoa */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {SPECIALTY_TABS.map((tab) => {
                const count = countsByTab[tab.key];
                if (count === 0 && tab.key !== "ALL" && tab.key !== "POPULAR") return null;
                const isActive = specialtyTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSpecialtyTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      isActive
                        ? "bg-navy! text-white! shadow-xs!"
                        : "bg-slate-100! text-slate-600! hover:bg-slate-200/80! hover:text-slate-800!"
                    }`}
                  >
                    <span>{lang === "vi" ? tab.labelVi : tab.labelEn}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isActive
                          ? "bg-white/25! text-white!"
                          : "bg-slate-200/80! text-slate-500!"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bố cục Card ngang (Horizontal Card) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {displayedSpecialties.map((spec) => {
                const Icon = getSpecialtyIcon(spec.tenChuyenKhoa);
                const isSelected = formValues.specialtyId === String(spec.id);
                const isChildSpec = isSpecialtyPediatric(spec.tenChuyenKhoa);

                return (
                  <button
                    key={spec.id}
                    ref={isSelected ? selectedCardRef : undefined}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      onChange("specialtyId", String(spec.id));
                      // Reset doctor khi đổi chuyên khoa
                      onChange("doctorId", "");
                      onChange("slotId", "");
                      onChange("slotTime", "");
                      onChange("gioBatDauKhung", "");
                    }}
                    className={`relative flex items-center gap-3 p-3 text-left rounded-xl border transition-all cursor-pointer scroll-mt-24 scroll-mb-4 ${
                      isSelected
                        ? "border-navy! bg-[#ECFDF5]! ring-2 ring-navy/20 shadow-sm"
                        : "border-slate-200/90! bg-white! hover:border-emerald-300! hover:bg-slate-50/60!"
                    }`}
                  >
                    {isChildSpec && (
                      <span className="absolute top-2 right-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        {lang === "vi" ? "Trẻ em" : "Kids"}
                      </span>
                    )}
                    {spec.anhMinhHoa ? (
                      <img
                        src={spec.anhMinhHoa}
                        alt={spec.tenChuyenKhoa}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-100"
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? "bg-navy text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        <Icon size={22} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 pr-6">
                      <span className="block text-sm font-bold text-slate-800 leading-tight">
                        {spec.tenChuyenKhoa}
                      </span>
                      {spec.moTa ? (
                        <span className="block text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                          {spec.moTa}
                        </span>
                      ) : (
                        <span className="block text-xs text-slate-400 mt-1 italic">
                          {lang === "vi" ? "Thăm khám & điều trị chuyên sâu" : "Specialized consultation"}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Nút Xem tất cả (Progressive Disclosure) */}
            {specialtyTab === "POPULAR" && danhSachChuyenKhoa.length > 8 && (
              <div className="mt-3.5 text-center">
                <button
                  type="button"
                  onClick={() => setSpecialtyTab("ALL")}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-navy hover:text-emerald-800 hover:underline cursor-pointer py-1 px-3.5 rounded-lg bg-emerald-50/80 border border-emerald-100 transition"
                >
                  <span>
                    {lang === "vi"
                      ? `Xem tất cả ${danhSachChuyenKhoa.length} chuyên khoa`
                      : `View all ${danhSachChuyenKhoa.length} specialties`}
                  </span>
                  <span>↓</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Nút tắt: Chưa rõ chuyên khoa? Chọn Nội tổng quát */}
        {generalInternal && formValues.specialtyId !== String(generalInternal.id) && (
          <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <span className="text-sm">💡</span>
              <span>
                {lang === "vi"
                  ? "Không chắc chắn nên khám khoa nào?"
                  : "Unsure which specialty fits your symptoms?"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onChange("specialtyId", String(generalInternal.id));
                onChange("doctorId", "");
                onChange("slotId", "");
                onChange("slotTime", "");
                onChange("gioBatDauKhung", "");
              }}
              className="font-bold text-navy hover:text-[#0b382a] hover:underline cursor-pointer"
            >
              {lang === "vi" ? "[Chọn khám Nội tổng quát]" : "[Select General Internal Medicine]"}
            </button>
          </div>
        )}

        {isPediatric && (
          <div className="mt-4 p-3 rounded-xl bg-amber-50/80 border border-amber-200/70 flex items-start gap-2.5 text-xs text-amber-900 animate-fade-in">
            <span className="text-amber-600 font-bold mt-0.5">ℹ</span>
            <div>
              <strong>
                {lang === "vi" ? "Lưu ý Khoa Nhi:" : "Pediatric Note:"}
              </strong>{" "}
              {lang === "vi"
                ? "Theo quy định y tế, khám Khoa Nhi bắt buộc cung cấp thông tin Người giám hộ (Bố/Mẹ/Người giám hộ) đi cùng."
                : "Guardian information is required for pediatric consultations."}
            </div>
          </div>
        )}
      </section>

      {/* 2. BÁC SĨ (TÙY CHỌN) */}
      <section
        className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm transition-all hover:border-slate-300"
        data-tour="appointment-doctors"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-bold text-sm">
              2
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>{lang === "vi" ? "Bác sĩ phụ trách" : "Doctor"}</span>
                <span className="text-xs font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  {lang === "vi" ? "Tùy chọn" : "Optional"}
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                {lang === "vi"
                  ? "Chọn bác sĩ mong muốn, hoặc để phòng khám tự động xếp bác sĩ phù hợp"
                  : "Choose a preferred doctor or let the clinic assign for you"}
              </p>
            </div>
          </div>
        </div>

        {bacSiError && (
          <div
            role="alert"
            className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            <span>
              {lang === "vi"
                ? "Không thể tải danh sách bác sĩ."
                : "Could not load doctors."}
            </span>
            <button
              type="button"
              onClick={() => void refetchBacSi()}
              className="font-semibold underline"
            >
              {lang === "vi" ? "Thử lại" : "Retry"}
            </button>
          </div>
        )}

        {loadingBacSi ? (
          <div className="flex items-center justify-center py-8 gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-navy" />
            <span>
              {lang === "vi"
                ? "Đang tải danh sách bác sĩ..."
                : "Loading doctors..."}
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {danhSachBacSi.length === 0 && !bacSiError && (
              <p className="col-span-full text-xs text-slate-500">
                {lang === "vi"
                  ? "Chưa có bác sĩ trong danh sách; bạn vẫn có thể chọn bác sĩ bất kỳ."
                  : "No doctors are listed; you can still choose any available doctor."}
              </p>
            )}
            {/* Lựa chọn mặc định: Bác sĩ bất kỳ */}
            <button
              type="button"
              onClick={() => {
                onChange("doctorId", "");
                onChange("slotId", "");
                onChange("slotTime", "");
                onChange("gioBatDauKhung", "");
              }}
              className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                !formValues.doctorId
                  ? "border-navy bg-emerald-50/50 ring-2 ring-navy/20 shadow-sm"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  !formValues.doctorId
                    ? "bg-navy text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <UserCheck size={20} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {lang === "vi" ? "Bác sĩ bất kỳ" : "Any Available Doctor"}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === "vi"
                    ? "Phòng khám tự động xếp bác sĩ còn nhiều chỗ nhất"
                    : "Clinic automatically assigns the best available doctor"}
                </p>
              </div>
            </button>

            {/* Danh sách bác sĩ từ API */}
            {danhSachBacSi.map((doc) => {
              const isSelected = formValues.doctorId === String(doc.id);

              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    onChange("doctorId", String(doc.id));
                    onChange("slotId", "");
                    onChange("slotTime", "");
                    onChange("gioBatDauKhung", "");
                  }}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                    isSelected
                      ? "border-navy bg-emerald-50/50 ring-2 ring-navy/20 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                  }`}
                >
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-200 shrink-0 border border-slate-200">
                    <AvatarImage
                      src={doc.anhDaiDien}
                      alt={doc.hoTen}
                      className="w-full h-full object-cover"
                      fallbackInitials={doc.hoTen.split(" ").slice(-1)[0]?.[0] || "BS"}
                      initialsClassName="w-full h-full flex items-center justify-center bg-emerald-100 text-emerald-800 font-bold text-sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {doc.hocVi ? `${doc.hocVi} ` : ""}
                      {doc.hoTen}
                    </p>
                    <p className="text-xs text-emerald-700 font-semibold truncate mt-0.5">
                      {doc.chucVu || doc.tenChuyenKhoa}
                    </p>
                    {doc.soNamKinhNghiem ? (
                      <p className="text-[11px] text-slate-400 mt-1">
                        {doc.soNamKinhNghiem}{" "}
                        {lang === "vi" ? "năm kinh nghiệm" : "years exp"}
                      </p>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. NGÀY KHÁM (BẮT BUỘC) */}
      <section
        className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm transition-all hover:border-slate-300"
        data-tour="appointment-date"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 text-navy font-bold text-sm">
              3
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>{lang === "vi" ? "Ngày khám" : "Appointment Date"}</span>
                <span className="text-rose-500 font-bold">*</span>
              </h2>
              <p className="text-xs text-slate-500">
                {lang === "vi"
                  ? "Chọn ngày khám để xem các ca làm việc còn mở"
                  : "Select an appointment date"}
              </p>
              {quyTac && (
                <p className="mt-1 text-[11px] text-slate-500">
                  {lang === "vi"
                    ? `Đặt trước tối đa ${quyTac.soNgayDatTruocToiDa} ngày; cần đặt trước ít nhất ${quyTac.datTruocToiThieuPhut} phút.`
                    : `Book up to ${quyTac.soNgayDatTruocToiDa} days ahead; at least ${quyTac.datTruocToiThieuPhut} minutes in advance.`}
                </p>
              )}
            </div>
          </div>

          {formValues.date && (
            <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
              {formValues.date}
            </span>
          )}
        </div>

        {errors.date && (
          <p className="text-xs text-rose-600 font-medium mb-3 flex items-center gap-1">
            <AlertCircle size={14} />
            {errors.date}
          </p>
        )}
        {holidayError && (
          <p role="alert" className="mb-3 text-xs text-rose-600">
            {holidayError}
          </p>
        )}
        {(availabilityError || holidaysError || policyError || earliestDateError) && (
          <p role="alert" className="mb-3 text-xs text-amber-700">
            {lang === "vi"
              ? "Một số thông tin ngày khám hoặc quy tắc đặt lịch chưa tải được. Khung giờ vẫn được kiểm tra khi bạn chọn ngày."
              : "Some appointment date or booking policy details could not be loaded. Availability will still be checked after selecting a date."}
          </p>
        )}
        {earliestDate && (
          <button
            type="button"
            className="mb-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            onClick={() => {
              onChange("date", earliestDate);
              onChange("slotId", "");
              onChange("slotTime", "");
              onChange("gioBatDauKhung", "");
            }}
          >
            <Calendar size={13} />
            {lang === "vi"
              ? `Ngày còn chỗ sớm nhất: ${earliestDate}`
              : `Earliest available date: ${earliestDate}`}
          </button>
        )}

        {/* Quick select pills */}
        {availabilityLoading ? (
          <div className="mb-4 flex h-[74px] items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-navy" />
            {lang === "vi" ? "Đang tải ngày còn chỗ..." : "Loading available dates..."}
          </div>
        ) : (
        <>
        {quickDays.length === 0 && (
          <p className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
            {lang === "vi"
              ? "7 ngày tới đã hết chỗ. Vui lòng chọn ngày khác bên dưới."
              : "No slots left in the next 7 days. Please choose another date below."}
          </p>
        )}
        <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 mb-4">
          {quickDays.map((item) => {
            const isSelected = formValues.date === item.dateStr;
            const isHoliday = holidays.has(item.dateStr);
            const remaining = availableDates.get(item.dateStr);

            return (
              <button
                key={item.dateStr}
                type="button"
                disabled={isHoliday}
                onClick={() => {
                  onChange("date", item.dateStr);
                  onChange("slotId", "");
                  onChange("slotTime", "");
                  onChange("gioBatDauKhung", "");
                }}
                className={`flex flex-col items-center py-2.5 px-1.5 rounded-xl text-center transition-all ${
                  isSelected
                    ? "border-2 border-emerald-800 bg-white text-slate-900 shadow-sm ring-2 ring-emerald-600/20"
                    : isHoliday
                      ? "border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                      : "border border-slate-200 bg-white hover:border-emerald-600 hover:bg-white text-slate-800"
                }`}
              >
                <span
                  className={`text-xs ${
                    isSelected ? "font-bold text-emerald-800" : "font-semibold text-slate-500"
                  }`}
                >
                  {lang === "vi" ? item.dayNameVi : item.dayNameEn}
                </span>
                <span className="text-base font-extrabold mt-0.5 text-slate-900">
                  {item.displayDate}
                </span>
                <span
                  className={`text-[10px] mt-1 px-1.5 py-0.5 rounded font-semibold ${
                    isSelected
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {isHoliday
                    ? lang === "vi"
                      ? "Ngày nghỉ"
                      : "Closed"
                    : remaining !== undefined
                      ? lang === "vi"
                        ? `Còn ${remaining} chỗ`
                        : `${remaining} left`
                      : lang === "vi"
                        ? "Xem ca"
                        : "View"}
                </span>
              </button>
            );
          })}
        </div>
        </>
        )}

        {/* Custom date picker */}
        <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
          <label
            htmlFor="custom-appointment-date"
            className="text-xs font-bold text-slate-600 flex items-center gap-1.5"
          >
            <Calendar size={14} />
            {lang === "vi" ? "Hoặc chọn ngày khác:" : "Or choose another date:"}
          </label>
          <DatePicker
            id="custom-appointment-date"
            format="DD/MM/YYYY"
            value={formValues.date ? dayjs(formValues.date, "YYYY-MM-DD") : null}
            disabledDate={(current) => {
              if (!current) return false;
              const today = dayjs().startOf("day");
              if (current.isBefore(today)) return true;
              if (quyTac?.soNgayDatTruocToiDa) {
                const maxDate = today.add(quyTac.soNgayDatTruocToiDa, "day");
                if (current.isAfter(maxDate)) return true;
              }
              const key = current.format("YYYY-MM-DD");
              if (
                availabilityKnown &&
                key >= dateRange.tuNgay &&
                key <= dateRange.denNgay &&
                !hasOpenSlots(key)
              ) {
                return true;
              }
              return false;
            }}
            onChange={(date) => {
              if (!date) {
                setHolidayError("");
                onChange("date", "");
                onChange("slotId", "");
                onChange("slotTime", "");
                onChange("gioBatDauKhung", "");
                return;
              }
              const dateStr = date.format("YYYY-MM-DD");
              const holidayReason = holidays.get(dateStr);
              if (holidayReason !== undefined) {
                setHolidayError(
                  lang === "vi"
                    ? `Phòng khám nghỉ ngày này: ${holidayReason}`
                    : `The clinic is closed on this date: ${holidayReason}`,
                );
                return;
              }
              setHolidayError("");
              onChange("date", dateStr);
              onChange("slotId", "");
              onChange("slotTime", "");
              onChange("gioBatDauKhung", "");
            }}
            placeholder={lang === "vi" ? "Chọn hoặc nhập ngày (DD/MM/YYYY)" : "DD/MM/YYYY"}
            className="text-sm font-semibold text-slate-800 border border-slate-300 rounded-lg px-3 py-1.5 bg-slate-50 focus:bg-white focus:border-navy outline-none"
          />
        </div>
      </section>

      {/* 4. KHUNG GIỜ KHÁM (SLOT) (BẮT BUỘC) */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm transition-all hover:border-slate-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 text-navy font-bold text-sm">
              4
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>
                  {lang === "vi" ? "Khung giờ khám (Slot)" : "Time Slot"}
                </span>
                <span className="text-rose-500 font-bold">*</span>
              </h2>
              <p className="text-xs text-slate-500">
                {lang === "vi"
                  ? "Khung giờ khám từ ca làm việc thực tế của phòng khám"
                  : "Available consultation time slots"}
              </p>
            </div>
          </div>

          {formValues.slotTime && (
            <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200 flex items-center gap-1">
              <Clock size={12} />
              {formValues.slotTime}
            </span>
          )}
        </div>

        {errors.slotId && (
          <p className="text-xs text-rose-600 font-medium mb-3 flex items-center gap-1">
            <AlertCircle size={14} />
            {errors.slotId}
          </p>
        )}

        {slotsError && allSlots.length > 0 && (
          <div
            role="alert"
            className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            <span>
              {lang === "vi"
                ? "Không thể làm mới khung giờ; đang hiển thị dữ liệu đã tải trước đó."
                : "Could not refresh slots; showing previously loaded results."}
            </span>
            <button
              type="button"
              onClick={() => void refetchSlots()}
              className="font-semibold underline"
            >
              {lang === "vi" ? "Thử lại" : "Retry"}
            </button>
          </div>
        )}

        {slotsError && allSlots.length === 0 ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-8 text-center text-sm text-rose-700"
          >
            <p>
              {lang === "vi"
                ? "Không thể tải khung giờ khám. Vui lòng thử lại."
                : "Could not load time slots. Please try again."}
            </p>
            <button
              type="button"
              onClick={() => void refetchSlots()}
              className="rounded-lg border border-rose-200 px-3 py-1.5 font-semibold hover:bg-white"
            >
              {lang === "vi" ? "Thử lại" : "Retry"}
            </button>
          </div>
        ) : loadingSlots ? (
          <div className="flex items-center justify-center py-10 gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-navy" />
            <span>
              {lang === "vi"
                ? "Đang tải khung giờ khám..."
                : "Loading time slots..."}
            </span>
          </div>
        ) : allSlots.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
            <CalendarX className="w-10 h-10 text-slate-400 mb-2" />
            <p className="text-sm font-bold text-slate-700">
              {lang === "vi"
                ? "Chưa có khung giờ khám khả dụng trong ngày này"
                : "No available slots on this date"}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              {lang === "vi"
                ? "Bác sĩ hoặc phòng khám chưa mở ca trực vào ngày đã chọn. Vui lòng chọn một ngày khác hoặc chọn bác sĩ khác."
                : "No active shifts found for the selected date. Please choose another date or doctor."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Ca sáng */}
            {morningSlots.length > 0 && (
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-400 tracking-wider mb-2.5">
                  <span>☀️ {lang === "vi" ? "Ca sáng" : "Morning Shift"}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {morningSlots.map((slot) => {
                    const isSelected = formValues.slotId === slot.key;

                    if (slot.hetCho) {
                      return (
                        <div
                          key={slot.key}
                          className="py-2.5 px-2 rounded-xl border border-slate-100 bg-slate-100/70 text-slate-400 text-center cursor-not-allowed select-none"
                          title={
                            lang === "vi"
                              ? "Khung giờ này đã kín"
                              : "Slot already booked"
                          }
                        >
                          <span className="text-xs font-semibold line-through block">
                            {slot.timeLabel}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {lang === "vi" ? "Hết chỗ" : "Full"}
                          </span>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={slot.key}
                        type="button"
                        onClick={() => {
                          onChange("slotId", slot.key);
                          onChange("slotTime", slot.timeLabel);
                          onChange("gioBatDauKhung", slot.gioBatDau);
                          if (slot.idLichLamViec) {
                            onChange("idLichLamViec", slot.idLichLamViec);
                          } else {
                            onChange("idLichLamViec", undefined);
                          }
                        }}
                        className={`py-2.5 px-2 rounded-xl text-center transition-all ${
                          isSelected
                            ? "border-2 border-emerald-800 bg-white text-slate-900 font-bold shadow-sm ring-2 ring-emerald-600/20"
                            : "border border-slate-200 bg-white hover:border-emerald-600 hover:bg-white text-slate-800 font-medium"
                        }`}
                      >
                        <span className="text-xs block text-slate-900 font-semibold">{slot.timeLabel}</span>
                        <span
                          className={`text-[10px] inline-block mt-0.5 px-1.5 py-0.5 rounded font-semibold ${
                            isSelected ? "text-emerald-900 bg-emerald-100" : "text-emerald-700 bg-emerald-50"
                          }`}
                        >
                          {lang === "vi"
                            ? `Còn ${slot.soChoConLai}/${slot.tongSoCho} chỗ`
                            : `${slot.soChoConLai}/${slot.tongSoCho} left`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Ca chiều */}
            {afternoonSlots.length > 0 && (
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-400 tracking-wider mb-2.5">
                  <span>
                    🌤️ {lang === "vi" ? "Ca chiều" : "Afternoon Shift"}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {afternoonSlots.map((slot) => {
                    const isSelected = formValues.slotId === slot.key;

                    if (slot.hetCho) {
                      return (
                        <div
                          key={slot.key}
                          className="py-2.5 px-2 rounded-xl border border-slate-100 bg-slate-100/70 text-slate-400 text-center cursor-not-allowed select-none"
                          title={
                            lang === "vi"
                              ? "Khung giờ này đã kín"
                              : "Slot already booked"
                          }
                        >
                          <span className="text-xs font-semibold line-through block">
                            {slot.timeLabel}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {lang === "vi" ? "Hết chỗ" : "Full"}
                          </span>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={slot.key}
                        type="button"
                        onClick={() => {
                          onChange("slotId", slot.key);
                          onChange("slotTime", slot.timeLabel);
                          onChange("gioBatDauKhung", slot.gioBatDau);
                          if (slot.idLichLamViec) {
                            onChange("idLichLamViec", slot.idLichLamViec);
                          } else {
                            onChange("idLichLamViec", undefined);
                          }
                        }}
                        className={`py-2.5 px-2 rounded-xl text-center transition-all ${
                          isSelected
                            ? "border-2 border-emerald-800 bg-white text-slate-900 font-bold shadow-sm ring-2 ring-emerald-600/20"
                            : "border border-slate-200 bg-white hover:border-emerald-600 hover:bg-white text-slate-800 font-medium"
                        }`}
                      >
                        <span className="text-xs block text-slate-900 font-semibold">{slot.timeLabel}</span>
                        <span
                          className={`text-[10px] inline-block mt-0.5 px-1.5 py-0.5 rounded font-semibold ${
                            isSelected ? "text-emerald-900 bg-emerald-100" : "text-emerald-700 bg-emerald-50"
                          }`}
                        >
                          {lang === "vi"
                            ? `Còn ${slot.soChoConLai}/${slot.tongSoCho} chỗ`
                            : `${slot.soChoConLai}/${slot.tongSoCho} left`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
