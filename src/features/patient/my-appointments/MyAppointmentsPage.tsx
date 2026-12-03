import { useSearchParams } from "react-router-dom";
import { DatePicker } from "antd";
import dayjs from "dayjs";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  CalendarDays,
  Calendar,
  List,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Search,
  Stethoscope,
  User,
  X,
  CheckCircle,
  Clock3,
  Ban,
  Loader2,
  Activity,
  Pill,
  FileText,
  CalendarClock,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PatientPortal } from "@/features/patient/PatientPortal";
import type { LichHenCuaToiResponse } from "@/types/booking.type";
import type { TrangThaiLichHen, LocLichHen } from "@/types/common.type";
import { formatFullDateWithWeekday } from "@/utils/dateFormatting";
import {
  useBookingActions,
  useChiTietLichHen,
  useDanhSachLichHen,
  useLichSuKham,
} from "@/hooks/useBooking";
import { formatDateTimeCompact, formatFullDate } from "@/utils/dateFormatting";
import { formatSlotRange } from "@/features/patient/appointment/appointment.utils";
import { matchesAppointmentSearch } from "@/features/patient/my-appointments/myAppointments.utils";
import { TicketCodeBadge } from "@/features/patient/my-appointments/components/TicketCodeBadge";
import { AppointmentReviewSection } from "./components/AppointmentReviewSection";
import { TicketDetailModal } from "./TicketDetailModal";
import styles from "./MyAppointmentsPage.module.css";

type TabStatus = "upcoming" | "done" | "cancelled";

const getApptCategory = (status: TrangThaiLichHen): TabStatus => {
  if (status === "DA_HOAN_THANH") return "done";
  if (
    status === "DA_HUY" ||
    status === "BI_TU_CHOI" ||
    status === "DA_HUY_DO_DOI_LICH"
  )
    return "cancelled";
  return "upcoming";
};

const STATUS_CONFIG = {
  upcoming: {
    label: { vi: "Sắp tới", en: "Upcoming" },
    cls: styles.badgeUpcoming,
    cardCls: styles.appointmentCardUpcoming,
    icon: <Clock3 size={11} />,
  },
  done: {
    label: { vi: "Đã khám", en: "Completed" },
    cls: styles.badgeDone,
    cardCls: styles.appointmentCardDone,
    icon: <CheckCircle size={11} />,
  },
  cancelled: {
    label: { vi: "Đã hủy", en: "Cancelled" },
    cls: styles.badgeCancelled,
    cardCls: styles.appointmentCardCancelled,
    icon: <Ban size={11} />,
  },
};

const toDateKey = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const getAppointmentDateKey = (value: string) => {
  const datePrefix = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim())?.[1];
  if (datePrefix) return datePrefix;

  const parsedDate = new Date(value);
  return Number.isNaN(parsedDate.getTime()) ? "" : toDateKey(parsedDate);
};

export function MyAppointmentsPage() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [scheduleView, setScheduleView] = useState<"day" | "week">("week");
  const [scheduleDate, setScheduleDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    toDateKey(new Date()),
  );
  const [activeTab, setActiveTab] = useState<TabStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [scope, setScope] = useState<"TAT_CA" | "BAN_THAN" | "NGUOI_KHAC">(
    "TAT_CA",
  );
  const [actionError, setActionError] = useState("");
  const [newShiftId, setNewShiftId] = useState("");
  const [newSpecialtyId, setNewSpecialtyId] = useState("");
  const [newSlot, setNewSlot] = useState("");
  const selectedTicket = searchParams.get("ticket") || null;
  const dialogRef = useRef<HTMLElement>(null);
  const calendarFilterFocusKey = useRef("");

  const setSelectedTicket = useCallback((ticket: string | null) => {
    const nextParams = new URLSearchParams(searchParams);
    if (ticket) {
      nextParams.set("ticket", ticket);
    } else {
      nextParams.delete("ticket");
    }
    setSearchParams(nextParams, { replace: ticket === null });
  }, [searchParams, setSearchParams]);

  // "Chi tiết": the ticket modal, deep-linked by ?phieu=<code> (opening pushes, so browser Back closes it)
  const selectedPhieu = searchParams.get("phieu") || null;
  const setSelectedPhieu = useCallback(
    (phieu: string | null, replace = phieu === null) => {
      const nextParams = new URLSearchParams(searchParams);
      if (phieu) {
        nextParams.set("phieu", phieu);
      } else {
        nextParams.delete("phieu");
      }
      setSearchParams(nextParams, { replace });
    },
    [searchParams, setSearchParams],
  );

  const handleCloseModal = useCallback(
    () => setSelectedTicket(null),
    [setSelectedTicket],
  );

  useEffect(() => {
    setActionError("");
    setNewShiftId("");
    setNewSpecialtyId("");
    setNewSlot("");
  }, [selectedTicket]);

  useEffect(() => {
    if (!selectedTicket) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialogRef.current?.focus();

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleCloseModal();
      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || document.activeElement === dialog)
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
      previouslyFocused?.focus();
    };
  }, [handleCloseModal, selectedTicket]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Overall appointments for tab counters
  const {
    danhSach: allAppointments,
    isLoading: isLoadingAllAppointments,
    isError: isAllAppointmentsError,
    refetch: refetchAllAppointments,
  } = useDanhSachLichHen({
    loc: "TAT_CA",
    cuaAi: scope,
    kichThuoc: 100,
  });

  const locParam: LocLichHen =
    activeTab === "upcoming"
      ? "SAP_TOI"
      : "TAT_CA";

  // Filtered appointments from API
  const {
    danhSach: listedAppointments,
    isLoading: isLoadingListedAppointments,
    isError: isListedAppointmentsError,
    refetch: refetchListedAppointments,
  } = useDanhSachLichHen({
    loc: locParam,
    cuaAi: scope,
    kichThuoc: 100,
  });
  const {
    lichSu,
    isLoading: isLoadingHistory,
    isError: isHistoryError,
    refetch: refetchHistory,
  } = useLichSuKham(
    { cuaAi: scope, trang: 0, kichThuoc: 100 },
    activeTab === "done",
  );
  // The list API ignores tuKhoa, so search runs here, over what each tab has loaded.
  const appointments = useMemo(() => {
    const source =
      activeTab === "done"
        ? lichSu.map((visit) => visit.lichHen)
        : listedAppointments;
    return source.filter((appointment) =>
      matchesAppointmentSearch(appointment, debouncedSearch),
    );
  }, [activeTab, debouncedSearch, lichSu, listedAppointments]);
  const {
    chiTiet,
    isLoading: loadingDetail,
    isError: isDetailError,
    refetch: refetchDetail,
  } = useChiTietLichHen(selectedTicket ?? undefined);
  const {
    huyLich,
    isCancelling,
    doiLich,
    isRescheduling,
  } = useBookingActions();



  const handleCancel = async (maPhieuKham: string) => {
    if (
      !window.confirm(
        vi ? "Bạn có chắc muốn hủy lịch hẹn này?" : "Cancel this appointment?",
      )
    )
      return;
    setActionError("");
    try {
      await huyLich({ maPhieuKham, data: {} });
    } catch (error) {
      setActionError(
        (error as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep ??
          (vi
            ? "Không thể hủy lịch hẹn."
            : "Could not cancel the appointment."),
      );
    }
  };

  const handleReschedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedTicket || !newSlot) return;
    setActionError("");
    try {
      await doiLich({
        maPhieuKham: selectedTicket,
        data: {
          ...(newShiftId
            ? { idLichLamViec: Number(newShiftId) }
            : { idChuyenKhoa: Number(newSpecialtyId) }),
          gioBatDauKhung: newSlot,
        },
      });
      handleCloseModal();
    } catch (error) {
      setActionError(
        (error as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep ??
          (vi ? "Không thể đổi lịch." : "Could not reschedule."),
      );
    }
  };

  const filtered = useMemo<LichHenCuaToiResponse[]>(
    () =>
      activeTab === "cancelled"
        ? appointments.filter(
            (appointment) =>
              getApptCategory(appointment.trangThai) === "cancelled",
          )
        : appointments,
    [activeTab, appointments],
  );

  const counts = useMemo(
    () => ({
      all: allAppointments.length,
      upcoming: allAppointments.filter(
        (appointment) => getApptCategory(appointment.trangThai) === "upcoming",
      ).length,
      done: allAppointments.filter(
        (appointment) => getApptCategory(appointment.trangThai) === "done",
      ).length,
      cancelled: allAppointments.filter(
        (appointment) =>
          getApptCategory(appointment.trangThai) === "cancelled",
      ).length,
    }),
    [allAppointments],
  );

  const appointmentsByDate = useMemo(() => {
    const grouped = new Map<string, LichHenCuaToiResponse[]>();
    filtered.forEach((appointment) => {
      const dateKey = getAppointmentDateKey(appointment.ngay);
      if (!dateKey) return;

      const group = grouped.get(dateKey) ?? [];
      group.push(appointment);
      grouped.set(dateKey, group);
    });
    return grouped;
  }, [filtered]);

  const selectedDayAppointments = appointmentsByDate.get(selectedDate) ?? [];
  const isAppointmentsLoading =
    activeTab === "done" ? isLoadingHistory : isLoadingListedAppointments;
  const isAppointmentsError =
    activeTab === "done" ? isHistoryError : isListedAppointmentsError;
  const refetchAppointments =
    activeTab === "done" ? refetchHistory : refetchListedAppointments;

  const tabs: { key: TabStatus | "all"; label: { vi: string; en: string } }[] =
    [
      { key: "all", label: { vi: "Tất cả", en: "All" } },
      { key: "upcoming", label: { vi: "Sắp tới", en: "Upcoming" } },
      { key: "done", label: { vi: "Đã khám", en: "Completed" } },
      { key: "cancelled", label: { vi: "Đã hủy", en: "Cancelled" } },
    ];

  // Calendar calculations (exact logic like Doctor workspace)
  const weekStart = new Date(scheduleDate);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));

  const calendarDays = Array.from(
    { length: scheduleView === "day" ? 1 : 7 },
    (_, index) => {
      const date = new Date(scheduleView === "day" ? scheduleDate : weekStart);
      if (scheduleView === "week") date.setDate(date.getDate() + index);
      return date;
    },
  );

  useEffect(() => {
    if (isAppointmentsLoading || isAppointmentsError) return;

    const filterKey = JSON.stringify([activeTab, scope, debouncedSearch]);
    if (calendarFilterFocusKey.current === filterKey) return;
    calendarFilterFocusKey.current = filterKey;

    if (calendarDays.some((date) => appointmentsByDate.has(toDateKey(date)))) {
      return;
    }

    const todayKey = toDateKey(new Date());
    const nextUpcomingDate = Array.from(appointmentsByDate.entries())
      .filter(
        ([dateKey, dayAppointments]) =>
          dateKey >= todayKey &&
          dayAppointments.some(
            (appointment) =>
              getApptCategory(appointment.trangThai) === "upcoming",
          ),
      )
      .map(([dateKey]) => dateKey)
      .sort()[0];

    const nearestAppointmentDate =
      nextUpcomingDate ??
      Array.from(appointmentsByDate.keys()).sort((left, right) => {
        const leftDistance = Math.abs(
          new Date(`${left}T00:00:00`).getTime() - Date.now(),
        );
        const rightDistance = Math.abs(
          new Date(`${right}T00:00:00`).getTime() - Date.now(),
        );
        return leftDistance - rightDistance;
      })[0];

    if (nearestAppointmentDate) {
      const date = new Date(`${nearestAppointmentDate}T00:00:00`);
      setScheduleDate(date);
      setSelectedDate(nearestAppointmentDate);
    }
  }, [
    activeTab,
    appointmentsByDate,
    calendarDays,
    debouncedSearch,
    isAppointmentsError,
    isAppointmentsLoading,
    scope,
  ]);

  const calendarTitle =
    scheduleView === "day"
      ? formatFullDateWithWeekday(scheduleDate, lang)
      : new Intl.DateTimeFormat(lang, {
          month: "long",
          year: "numeric",
        }).format(scheduleDate);

  const moveCalendar = (direction: number) => {
    const offset = direction * (scheduleView === "day" ? 1 : 7);
    const nextScheduleDate = new Date(scheduleDate);
    nextScheduleDate.setDate(nextScheduleDate.getDate() + offset);
    const nextSelectedDate = new Date(`${selectedDate}T00:00:00`);
    nextSelectedDate.setDate(nextSelectedDate.getDate() + offset);

    setScheduleDate(nextScheduleDate);
    setSelectedDate(toDateKey(nextSelectedDate));
  };

  const isToday = (date: Date) =>
    date.toDateString() === new Date().toDateString();

  const renderAppointmentCard = (appt: LichHenCuaToiResponse) => {
    const d = new Date(appt.ngay);
    const category = getApptCategory(appt.trangThai);
    const cfg = STATUS_CONFIG[category];
    return (
      <div
        key={appt.maPhieuKham}
        role="listitem"
        className={`${styles.appointmentCard} ${cfg.cardCls}`}
      >
        {/* Date block */}
        <div
          className={`${styles.dateBlock} ${category === "done" ? styles.dateBlockDone : category === "cancelled" ? styles.dateBlockCancelled : ""}`}
        >
          <span className={styles.dateDay}>
            {d.toLocaleDateString(vi ? "vi-VN" : "en-US", { day: "2-digit" })}
          </span>
          <span className={styles.dateMonth}>
            {d.toLocaleDateString(vi ? "vi-VN" : "en-US", { month: "short" })}
          </span>
        </div>

        {/* Info */}
        <div className={styles.appointmentInfo}>
          <div className={styles.appointmentDoctor}>{appt.bacSi.hoTen}</div>
          <div className={styles.appointmentMeta}>
            <span className={styles.appointmentMetaItem}>
              <Stethoscope size={12} />
              {appt.tenChuyenKhoa}
            </span>
            <span className={styles.appointmentMetaItem}>
              <Clock size={12} />
              {formatDateTimeCompact(appt.gioKhamDuKien)}
            </span>
            <span className={styles.appointmentMetaItem}>
              <MapPin size={12} />
              {appt.phongKham.tenPhong}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            {appt.maTraCuu && <TicketCodeBadge code={appt.maTraCuu} />}
            <div className={styles.patientTag}>
              <User size={10} />
              {appt.hoTenBenhNhan}
              {appt.laBanThan ? (vi ? " (Bản thân)" : " (Self)") : ""}
            </div>
            {appt.nguoiDat === "KHACH" && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                ✓ {vi ? "Đặt dạng Khách (Đã liên kết)" : "Booked as Guest (Synced)"}
              </span>
            )}
          </div>
          {appt.lyDoKham && (
            <p className="mt-1 text-xs italic text-slate-500">
              {appt.lyDoKham}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className={styles.appointmentActions}>
          <span className={`${styles.badge} ${cfg.cls}`}>
            {cfg.icon}
            {cfg.label[lang]}
          </span>
          {category === "upcoming" && (
            <>
              <button
                type="button"
                className={`${styles.btnSmall} ${styles.btnSmallOutline}`}
                onClick={() => setSelectedPhieu(appt.maPhieuKham)}
                aria-label={`${vi ? "Chi tiết lịch hẹn" : "Appointment details"} ${appt.maPhieuKham}`}
              >
                {vi ? "Chi tiết" : "Details"}
              </button>
              {appt.duocHuyDoi && (
                <button
                  type="button"
                  className={`${styles.btnSmall} ${styles.btnSmallOutline}`}
                  onClick={() => setSelectedTicket(appt.maPhieuKham)}
                  aria-label={`${vi ? "Đổi lịch hẹn" : "Reschedule appointment"} ${appt.maPhieuKham}`}
                >
                  {vi ? "Đổi lịch" : "Reschedule"}
                </button>
              )}
              {appt.duocHuyDoi && (
                <button
                  type="button"
                  className={`${styles.btnSmall} ${styles.btnSmallDanger}`}
                  disabled={isCancelling}
                  onClick={() => void handleCancel(appt.maPhieuKham)}
                  aria-label={`${vi ? "Hủy lịch hẹn" : "Cancel appointment"} ${appt.maPhieuKham}`}
                >
                  <X size={11} />
                  {vi ? "Hủy lịch" : "Cancel"}
                </button>
              )}
            </>
          )}
          {category === "done" && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className={`${styles.btnSmall} ${styles.btnSmallOutline}`}
                onClick={() => setSelectedTicket(appt.maPhieuKham)}
                aria-label={`${vi ? "Đánh giá lịch hẹn" : "Review appointment"} ${appt.maPhieuKham}`}
              >
                {vi ? "Đánh giá" : "Review"}
              </button>
              <button
                type="button"
                className={`${styles.btnSmall} ${styles.btnSmallPrimary}`}
                onClick={() => setSelectedTicket(appt.maPhieuKham)}
                aria-label={`${vi ? "Xem kết quả lịch hẹn" : "View appointment result"} ${appt.maPhieuKham}`}
              >
                {vi ? "Xem kết quả" : "View result"}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <PatientPortal>
      <div className={styles.page}>
        {/* ─── Page Header ─── */}
        <div className={styles.pageHeader}>
          <div className={styles.pageHeaderLeft}>
            <div className={styles.pageHeaderIcon}>
              <CalendarDays size={22} />
            </div>
            <div>
              <h1 className={styles.pageTitle}>
                {vi ? "Lịch hẹn của tôi" : "My Appointments"}
              </h1>
              <p className={styles.pageSubtitle}>
                {vi
                  ? "Xem và quản lý lịch hẹn của bạn và người thân"
                  : "View and manage your appointments and family members'"}
              </p>
            </div>
          </div>

          {/* View Mode Toggle: Calendar vs List */}
          <div
            className={styles.segmented}
            role="group"
            aria-label={vi ? "Chế độ xem" : "View mode"}
          >
            <button
              type="button"
              className={viewMode === "calendar" ? styles.selected : ""}
              aria-pressed={viewMode === "calendar"}
              onClick={() => setViewMode("calendar")}
            >
              <Calendar size={13} aria-hidden="true" />
              {vi ? "Lịch khám" : "Calendar"}
            </button>
            <button
              type="button"
              className={viewMode === "list" ? styles.selected : ""}
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
            >
              <List size={13} aria-hidden="true" />
              {vi ? "Danh sách" : "List"}
            </button>
          </div>
        </div>

        {/* ─── Tabs ─── */}
        <div
          className={styles.tabBar}
          role="tablist"
          aria-label={vi ? "Lọc theo trạng thái lịch hẹn" : "Filter by appointment status"}
        >
          {tabs.map((t) => (
            <button
              key={t.key}
              id={`appointments-tab-${t.key}`}
              type="button"
              role="tab"
              aria-selected={activeTab === t.key}
              aria-controls="appointments-panel"
              tabIndex={activeTab === t.key ? 0 : -1}
              className={`${styles.tab} ${activeTab === t.key ? styles.tabActive : ""}`}
              onClick={() => setActiveTab(t.key)}
              onKeyDown={(event) => {
                const currentIndex = tabs.findIndex((tab) => tab.key === t.key);
                let nextTab: TabStatus | "all" | undefined;
                if (event.key === "ArrowRight") {
                  nextTab = tabs[(currentIndex + 1) % tabs.length].key;
                } else if (event.key === "ArrowLeft") {
                  nextTab =
                    tabs[(currentIndex - 1 + tabs.length) % tabs.length].key;
                } else if (event.key === "Home") {
                  nextTab = tabs[0].key;
                } else if (event.key === "End") {
                  nextTab = tabs[tabs.length - 1].key;
                }
                if (nextTab) {
                  event.preventDefault();
                  setActiveTab(nextTab);
                  document.getElementById(`appointments-tab-${nextTab}`)?.focus();
                }
              }}
            >
              {t.label[lang]}
              <span className={styles.tabCount} aria-live="polite">
                {isLoadingAllAppointments
                  ? "…"
                  : isAllAppointmentsError
                    ? "—"
                    : counts[t.key]}
              </span>
            </button>
          ))}
        </div>
        {isAllAppointmentsError && (
          <p role="alert" className="text-sm text-rose-700">
            {vi
              ? "Không thể tải số lượng lịch hẹn."
              : "Could not load appointment counts."}
          </p>
        )}
        {isAllAppointmentsError && (
          <button
            type="button"
            className="mt-1 text-sm font-semibold text-emerald-800 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            onClick={() => void refetchAllAppointments()}
          >
            {vi ? "Thử tải lại số lượng" : "Retry loading counts"}
          </button>
        )}

        {/* ─── Filter bar ─── */}
        <div className={styles.filterBar}>
          <div className={styles.searchWrap}>
            <Search
              size={15}
              className={styles.searchIcon}
              aria-hidden="true"
            />
            <input
              id="appointment-search"
              className={styles.searchInput}
              type="search"
              aria-label={vi ? "Tìm kiếm lịch hẹn" : "Search appointments"}
              placeholder={
                vi
                  ? "Tìm mã phiếu khám, bác sĩ, chuyên khoa, bệnh nhân..."
                  : "Search ticket code, doctor, specialty, patient..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label={
              vi ? "Lọc lịch theo người khám" : "Filter appointments by patient"
            }
            className={styles.searchInput}
            value={scope}
            onChange={(event) => setScope(event.target.value as typeof scope)}
          >
            <option value="TAT_CA">
              {vi ? "Tất cả lịch" : "All appointments"}
            </option>
            <option value="BAN_THAN">
              {vi ? "Lịch của tôi" : "My appointments"}
            </option>
            <option value="NGUOI_KHAC">
              {vi ? "Lịch người thân" : "Family appointments"}
            </option>
          </select>
        </div>

        {/* ─── Main Content ─── */}
        <div
          id="appointments-panel"
          role="tabpanel"
          aria-labelledby={`appointments-tab-${activeTab}`}
          tabIndex={0}
        >
        {isAppointmentsLoading ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500"
          >
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            {vi ? "Đang tải lịch hẹn..." : "Loading appointments..."}
          </div>
        ) : isAppointmentsError ? (
          <div role="alert" className="py-12 text-center">
            <p className="text-sm text-rose-700">
              {vi
                ? "Không thể tải lịch hẹn. Vui lòng thử lại."
                : "Could not load appointments. Please try again."}
            </p>
            <button
              type="button"
              className="mt-3 text-sm font-semibold text-emerald-800 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              onClick={() => void refetchAppointments()}
            >
              {vi ? "Thử lại" : "Try again"}
            </button>
          </div>
        ) : viewMode === "calendar" ? (
          <>
            {/* Calendar Widget (like Doctor Workspace) */}
            <section
              className={styles.calendar}
              aria-label={vi ? "Lịch hẹn khám" : "Appointment calendar"}
            >
              <div className={styles.calendarToolbar}>
                <div className={styles.calendarNavigation}>
                  <button
                    type="button"
                    onClick={() => moveCalendar(-1)}
                    aria-label={
                      vi ? "Khoảng thời gian trước" : "Previous period"
                    }
                  >
                    <ChevronLeft size={17} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const today = new Date();
                      setScheduleDate(today);
                      setSelectedDate(toDateKey(today));
                    }}
                  >
                    {vi ? "Hôm nay" : "Today"}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCalendar(1)}
                    aria-label={
                      vi ? "Khoảng thời gian tiếp theo" : "Next period"
                    }
                  >
                    <ChevronRight size={17} aria-hidden="true" />
                  </button>

                  <div className="hidden sm:inline-block ml-1">
                    <DatePicker
                      value={selectedDate ? dayjs(selectedDate) : dayjs(scheduleDate)}
                      format="DD/MM/YYYY"
                      allowClear={false}
                      size="small"
                      placeholder={vi ? "Chọn ngày" : "Select date"}
                      className="w-32 text-xs"
                      onChange={(date) => {
                        if (!date) return;
                        const nextDate = date.toDate();
                        setScheduleDate(nextDate);
                        setSelectedDate(date.format("YYYY-MM-DD"));
                      }}
                    />
                  </div>
                </div>

                <h2>{calendarTitle}</h2>

                {/* Day / Week segmented switch */}
                <div
                  className={styles.segmented}
                  role="group"
                  aria-label={vi ? "Chế độ xem lịch" : "Schedule view"}
                >
                  <button
                    type="button"
                    className={scheduleView === "day" ? styles.selected : ""}
                    aria-pressed={scheduleView === "day"}
                    onClick={() => setScheduleView("day")}
                  >
                    {vi ? "Ngày" : "Day"}
                  </button>
                  <button
                    type="button"
                    className={scheduleView === "week" ? styles.selected : ""}
                    aria-pressed={scheduleView === "week"}
                    onClick={() => setScheduleView("week")}
                  >
                    {vi ? "Tuần" : "Week"}
                  </button>
                </div>
              </div>

              <div
                className={`${styles.calendarGrid} ${scheduleView === "day" ? styles.calendarDay : ""}`}
              >
                {calendarDays.map((date) => {
                  const dateKey = toDateKey(date);
                  const isSelected = selectedDate === dateKey;
                  const dayAppts = appointmentsByDate.get(dateKey) ?? [];
                  const dayLabel = new Intl.DateTimeFormat(lang, {
                    weekday: "short",
                  }).format(date);
                  const dateLabel = new Intl.DateTimeFormat(lang, {
                    day: "numeric",
                    month: "short",
                  }).format(date);

                  return (
                    <button
                      type="button"
                      key={date.toISOString()}
                      className={`${styles.calendarDayCell} ${isToday(date) ? styles.calendarToday : ""} ${isSelected ? styles.calendarDayCellSelected : ""}`}
                      onClick={() => {
                        setSelectedDate(dateKey);
                        setScheduleDate(date);
                        if (scheduleView === "day") {
                          // Already in day view
                        }
                      }}
                      aria-label={`${dayLabel} ${dateLabel}`}
                    >
                      <span className={styles.calendarDayName}>{dayLabel}</span>
                      <strong className={styles.calendarDate}>
                        {date.getDate()}
                      </strong>

                      {dayAppts.length > 0 ? (
                        <span className={styles.calendarApptList}>
                          {dayAppts.map((appt) => {
                            const category = getApptCategory(appt.trangThai);
                            const apptClass =
                              category === "done"
                                ? styles.calendarApptDone
                                : category === "cancelled"
                                  ? styles.calendarApptCancelled
                                  : styles.calendarApptUpcoming;

                            return (
                              <span
                                key={appt.maPhieuKham}
                                className={`${styles.calendarApptItem} ${apptClass}`}
                              >
                                <span className={styles.calendarApptTime}>
                                  <Clock3 size={11} aria-hidden="true" />
                                  {formatSlotRange(appt.gioKhamDuKien)}
                                </span>
                                <span className={styles.calendarApptDoctor}>
                                  {appt.bacSi.hoTen}
                                </span>
                                <span className={styles.calendarApptSpecialty}>
                                  {appt.tenChuyenKhoa}
                                </span>
                                <span className={styles.calendarApptPatient}>
                                  {appt.hoTenBenhNhan}
                                </span>
                              </span>
                            );
                          })}
                        </span>
                      ) : (
                        <span className={styles.calendarOff}>
                          {vi ? "Không có lịch" : "No appointments"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Selected Date Appointments Section */}
            <section className={styles.selectedDaySection}>
              <div className={styles.selectedDayHeader}>
                <h3 className={styles.selectedDayTitle}>
                  <CalendarDays size={18} />
                  {vi
                    ? `Lịch hẹn ngày ${formatFullDateWithWeekday(selectedDate, lang)}`
                    : `Appointments on ${formatFullDateWithWeekday(selectedDate, lang)}`}
                  <span className="text-xs font-medium text-slate-500">
                    ({selectedDayAppointments.length}{" "}
                    {vi ? "lịch hẹn" : "appointments"})
                  </span>
                </h3>
                {scheduleView === "week" && (
                  <button
                    type="button"
                    className={`${styles.btnSmall} ${styles.btnSmallOutline}`}
                    onClick={() => {
                      setScheduleDate(new Date(selectedDate + "T00:00:00"));
                      setScheduleView("day");
                    }}
                  >
                    {vi ? "Xem chi tiết ngày" : "View day details"}
                  </button>
                )}
              </div>

              {selectedDayAppointments.length === 0 ? (
                <div className="py-5 text-center text-sm text-slate-500">
                  {vi
                    ? "Không có lịch hẹn nào trong ngày này. Bạn có thể chọn ngày khác trên lịch để xem."
                    : "No appointments scheduled for this day. Select another date on the calendar."}
                </div>
              ) : (
                <div className={styles.appointmentList} role="list">
                  {selectedDayAppointments.map((appt) =>
                    renderAppointmentCard(appt),
                  )}
                </div>
              )}
            </section>
          </>
        ) : /* List Mode */
        filtered.length === 0 ? (
          <div className={styles.emptyState}>
            <CalendarDays size={48} />
            <p className={styles.emptyStateTitle}>
              {vi ? "Không có lịch hẹn nào" : "No appointments found"}
            </p>
            <p className={styles.emptyStateDesc}>
              {vi
                ? "Thử thay đổi bộ lọc hoặc đặt lịch mới."
                : "Try adjusting your filters or book a new appointment."}
            </p>
          </div>
        ) : (
          <div className={styles.appointmentList} role="list">
            {filtered.map((appt) => renderAppointmentCard(appt))}
          </div>
        )}
        </div>
      </div>
      {actionError && !selectedTicket && (
        <p
          role="alert"
          className="mx-auto max-w-5xl px-5 pb-4 text-sm text-rose-700"
        >
          {actionError}
        </p>
      )}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) handleCloseModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="appointment-dialog-title"
            aria-busy={loadingDetail}
            tabIndex={-1}
            ref={dialogRef}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl"
          >
            <header className="flex flex-shrink-0 items-center justify-between gap-4 border-b border-slate-100 bg-white px-6 py-4">
              <div>
                <p className="text-xs font-bold uppercase text-emerald-800">
                  {vi ? "Phiếu khám" : "Appointment ticket"}
                </p>
                <h2
                  id="appointment-dialog-title"
                  className="mt-1 text-lg font-bold text-slate-900 sm:text-xl"
                >
                  {vi ? "Chi tiết lịch hẹn khám" : "Appointment Details"}
                </h2>
                <p className="mt-1 text-xs font-mono font-semibold text-slate-500">
                  #{selectedTicket}
                </p>
              </div>
              <button
                type="button"
                className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                onClick={handleCloseModal}
                aria-label={vi ? "Đóng chi tiết lịch hẹn" : "Close appointment details"}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div
              className="flex-1 space-y-5 overflow-y-auto p-6"
              aria-live="polite"
            >
            {loadingDetail ? (
              <div
                role="status"
                className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500"
              >
                <Loader2
                  size={32}
                  className="animate-spin text-emerald-700"
                  aria-hidden="true"
                />
                <p className="text-sm">
                  {vi
                    ? "Đang tải thông tin phiếu khám..."
                    : "Loading appointment details..."}
                </p>
              </div>
            ) : isDetailError ? (
              <div role="alert" className="py-8 text-center">
                <p className="text-sm text-rose-700">
                  {vi
                    ? "Không thể tải chi tiết lịch hẹn."
                    : "Could not load appointment details."}
                </p>
                <button
                  type="button"
                  className="mt-3 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  onClick={() => void refetchDetail()}
                >
                  {vi ? "Thử lại" : "Try again"}
                </button>
              </div>
            ) : chiTiet ? (
              <div className="space-y-5">
                    {/* Guest linked banner */}
                    {chiTiet.lichHen.nguoiDat === "KHACH" && (
                      <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-950 font-medium flex items-center gap-2.5">
                        <span className="font-bold flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white text-[11px]">✓</span>
                        <span>
                          {vi
                            ? "Lượt khám này ban đầu được đặt dưới dạng Khách và đã được tự động liên kết thành công vào tài khoản theo số CCCD."
                            : "This visit was originally booked as a Guest and has been automatically linked to your account via National ID."}
                        </span>
                      </div>
                    )}

                    {/* Section 1: Thông tin Lịch hẹn & Bác sĩ */}
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200/60 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide bg-emerald-100 text-emerald-800">
                            STT: {chiTiet.lichHen.soThuTu || "—"}
                          </span>
                          <span className="text-xs text-slate-500 font-medium">
                            {formatFullDateWithWeekday(chiTiet.lichHen.ngay, lang)}
                          </span>
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                          {chiTiet.lichHen.trangThai}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="flex items-start gap-2.5 p-2.5 bg-white rounded-xl border border-slate-100">
                          <Stethoscope size={16} className="text-emerald-700 mt-0.5 shrink-0" />
                          <div>
                            <span className="text-[11px] text-slate-400 block font-medium uppercase">
                              {vi ? "Bác sĩ phụ trách" : "Doctor"}
                            </span>
                            <strong className="text-slate-800 text-sm">
                              {chiTiet.lichHen.bacSi.hoTen}
                            </strong>
                            <span className="text-[11px] text-emerald-800 block font-semibold mt-0.5">
                              {chiTiet.lichHen.tenChuyenKhoa}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5 p-2.5 bg-white rounded-xl border border-slate-100">
                          <Clock size={16} className="text-emerald-700 mt-0.5 shrink-0" />
                          <div>
                            <span className="text-[11px] text-slate-400 block font-medium uppercase">
                              {vi ? "Giờ khám dự kiến" : "Estimated Time"}
                            </span>
                            <strong className="text-slate-800 text-sm">
                              {formatDateTimeCompact(chiTiet.lichHen.gioKhamDuKien)}
                            </strong>
                            {chiTiet.lichHen.phongKham && (
                              <span className="text-[11px] text-slate-600 block mt-0.5">
                                <MapPin size={11} className="inline mr-1 text-slate-400" />
                                {chiTiet.lichHen.phongKham.tenPhong} {chiTiet.lichHen.phongKham.tang ? `(${chiTiet.lichHen.phongKham.tang})` : ""}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    {/* Section 2: Thông tin Người khám */}
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-3">
                      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                        <User size={15} className="text-emerald-700" />
                        {vi ? "Thông tin người đến khám" : "Patient Information"}
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                        <div className="p-2.5 bg-slate-50 rounded-xl">
                          <span className="text-slate-400 block text-[11px]">{vi ? "Họ và tên" : "Full Name"}</span>
                          <strong className="text-slate-800 text-sm">{chiTiet.lichHen.hoTenBenhNhan}</strong>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-xl">
                          <span className="text-slate-400 block text-[11px]">{vi ? "Ngày sinh" : "Date of Birth"}</span>
                          <span className="text-slate-800 font-semibold">{chiTiet.ngaySinhBenhNhan || "—"}</span>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-xl">
                          <span className="text-slate-400 block text-[11px]">{vi ? "Giới tính" : "Gender"}</span>
                          <span className="text-slate-800 font-semibold">
                            {chiTiet.gioiTinhBenhNhan === "NAM" ? (vi ? "Nam" : "Male") : chiTiet.gioiTinhBenhNhan === "NU" ? (vi ? "Nữ" : "Female") : (vi ? "Khác" : "Other")}
                          </span>
                        </div>
                        {chiTiet.soDienThoaiLienHe && (
                          <div className="p-2.5 bg-slate-50 rounded-xl">
                            <span className="text-slate-400 block text-[11px]">{vi ? "Điện thoại liên hệ" : "Phone"}</span>
                            <span className="text-slate-800 font-semibold font-mono">{chiTiet.soDienThoaiLienHe}</span>
                          </div>
                        )}
                        {chiTiet.lichHen.lyDoKham && (
                          <div className="p-2.5 bg-slate-50 rounded-xl sm:col-span-2">
                            <span className="text-slate-400 block text-[11px]">{vi ? "Lý do khám" : "Reason"}</span>
                            <span className="text-slate-700">{chiTiet.lichHen.lyDoKham}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  {chiTiet.ketQua && (
                    <section className="border-t border-slate-200 pt-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                          <FileText size={18} className="text-emerald-700" />
                          {vi ? "Hồ sơ kết quả khám & Bệnh án" : "Medical Examination Record"}
                        </h3>
                        {chiTiet.lichHen.maLuotKham && (
                          <span className="text-xs text-slate-600">
                            {vi ? "Mã lượt khám: " : "Examination code: "}
                            <span className="font-mono font-bold text-slate-900">{chiTiet.lichHen.maLuotKham}</span>
                          </span>
                        )}
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {vi ? "Đã có kết luận" : "Completed Record"}
                        </span>
                      </div>

                      {/* Lý do & Khám lâm sàng */}
                      {(chiTiet.ketQua.lyDoKham || chiTiet.ketQua.khamLamSang) && (
                        <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1.5 border border-slate-200/70">
                          {chiTiet.ketQua.lyDoKham && (
                            <p>
                              <b className="text-slate-900">{vi ? "Lý do khám:" : "Chief complaint:"} </b>
                              {chiTiet.ketQua.lyDoKham}
                            </p>
                          )}
                          {chiTiet.ketQua.khamLamSang && (
                            <p>
                              <b className="text-slate-900">{vi ? "Khám lâm sàng:" : "Clinical notes:"} </b>
                              {chiTiet.ketQua.khamLamSang}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Chẩn đoán & ICD-10 */}
                      <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 space-y-2">
                        <div className="flex items-start gap-2 text-xs">
                          <span className="font-bold text-emerald-900 shrink-0 mt-0.5">
                            {vi ? "Chẩn đoán xác định:" : "Primary diagnosis:"}
                          </span>
                          <span className="font-semibold text-slate-900 text-sm">
                            {chiTiet.ketQua.chanDoan}
                          </span>
                        </div>
                        {(chiTiet.ketQua.icdChinh || chiTiet.ketQua.maIcdChinh) && (
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-emerald-900 shrink-0">
                              {vi ? "Mã bệnh (ICD-10):" : "ICD-10 Code:"}
                            </span>
                            <span className="inline-block px-2 py-0.5 rounded bg-emerald-200/70 text-emerald-900 font-mono font-bold text-xs">
                              {chiTiet.ketQua.icdChinh ? `${chiTiet.ketQua.icdChinh.ma} - ${chiTiet.ketQua.icdChinh.ten}` : chiTiet.ketQua.maIcdChinh}
                            </span>
                          </div>
                        )}
                        {chiTiet.ketQua.chanDoanKemTheo && (
                          <div className="flex items-start gap-2 text-xs text-slate-600">
                            <span className="font-medium shrink-0">{vi ? "Chẩn đoán kèm theo:" : "Secondary diagnosis:"}</span>
                            <span>{chiTiet.ketQua.chanDoanKemTheo}</span>
                          </div>
                        )}
                      </div>

                      {/* Chỉ số sinh hiệu */}
                      {chiTiet.ketQua.sinhHieu && (
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                            <Activity size={14} className="text-rose-500" />
                            {vi ? "Chỉ số sinh hiệu đo được" : "Vital Signs"}
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                            {(chiTiet.ketQua.sinhHieu.huyetApTamThu || chiTiet.ketQua.sinhHieu.huyetApTamTruong) && (
                              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                                <span className="text-slate-400 block text-[11px]">{vi ? "Huyết áp" : "Blood pressure"}</span>
                                <strong className="text-slate-800 text-sm">
                                  {chiTiet.ketQua.sinhHieu.huyetApTamThu ?? "—"} / {chiTiet.ketQua.sinhHieu.huyetApTamTruong ?? "—"}{" "}
                                  <span className="text-[11px] font-normal text-slate-500">mmHg</span>
                                </strong>
                              </div>
                            )}
                            {chiTiet.ketQua.sinhHieu.mach !== undefined && (
                              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                                <span className="text-slate-400 block text-[11px]">{vi ? "Mạch" : "Pulse"}</span>
                                <strong className="text-slate-800 text-sm">
                                  {chiTiet.ketQua.sinhHieu.mach}{" "}
                                  <span className="text-[11px] font-normal text-slate-500">{vi ? "nhịp/phút" : "bpm"}</span>
                                </strong>
                              </div>
                            )}
                            {chiTiet.ketQua.sinhHieu.nhietDo !== undefined && (
                              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                                <span className="text-slate-400 block text-[11px]">{vi ? "Thân nhiệt" : "Temp"}</span>
                                <strong className="text-slate-800 text-sm">
                                  {chiTiet.ketQua.sinhHieu.nhietDo}{" "}
                                  <span className="text-[11px] font-normal text-slate-500">°C</span>
                                </strong>
                              </div>
                            )}
                            {chiTiet.ketQua.sinhHieu.nhipTho !== undefined && (
                              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                                <span className="text-slate-400 block text-[11px]">{vi ? "Nhịp thở" : "Respiration"}</span>
                                <strong className="text-slate-800 text-sm">
                                  {chiTiet.ketQua.sinhHieu.nhipTho}{" "}
                                  <span className="text-[11px] font-normal text-slate-500">{vi ? "lần/phút" : "bpm"}</span>
                                </strong>
                              </div>
                            )}
                            {chiTiet.ketQua.sinhHieu.canNang !== undefined && (
                              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                                <span className="text-slate-400 block text-[11px]">{vi ? "Cân nặng" : "Weight"}</span>
                                <strong className="text-slate-800 text-sm">
                                  {chiTiet.ketQua.sinhHieu.canNang}{" "}
                                  <span className="text-[11px] font-normal text-slate-500">kg</span>
                                </strong>
                              </div>
                            )}
                            {chiTiet.ketQua.sinhHieu.chieuCao !== undefined && (
                              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                                <span className="text-slate-400 block text-[11px]">{vi ? "Chiều cao" : "Height"}</span>
                                <strong className="text-slate-800 text-sm">
                                  {chiTiet.ketQua.sinhHieu.chieuCao}{" "}
                                  <span className="text-[11px] font-normal text-slate-500">cm</span>
                                </strong>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Đơn thuốc */}
                      {chiTiet.ketQua.donThuoc && chiTiet.ketQua.donThuoc.length > 0 && (
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                            <Pill size={14} className="text-blue-500" />
                            {vi ? "Đơn thuốc được kê" : "Prescription"}
                          </h4>
                          <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold">
                                <tr>
                                  <th className="p-2.5">#</th>
                                  <th className="p-2.5">{vi ? "Tên thuốc / Hoạt chất" : "Medication"}</th>
                                  <th className="p-2.5">{vi ? "Liều dùng & Cách dùng" : "Dosage & Usage"}</th>
                                  <th className="p-2.5">{vi ? "Số ngày" : "Days"}</th>
                                  <th className="p-2.5">{vi ? "Số lượng" : "Qty"}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {chiTiet.ketQua.donThuoc.map((medicine, index) => (
                                  <tr key={`${medicine.tenThuoc}-${index}`} className="hover:bg-slate-50/50">
                                    <td className="p-2.5 font-medium text-slate-400">{index + 1}</td>
                                    <td className="p-2.5">
                                      <strong className="text-slate-800 block">{medicine.tenThuoc}</strong>
                                      {medicine.hamLuong && (
                                        <span className="text-[11px] text-slate-500">{medicine.hamLuong}</span>
                                      )}
                                      {medicine.hoatChat && (
                                        <span className="text-[11px] text-slate-400 block italic">({medicine.hoatChat})</span>
                                      )}
                                    </td>
                                    <td className="p-2.5">
                                      <span className="font-medium text-slate-700">{medicine.lieuDung}</span>
                                      {medicine.soLanMoiNgay && (
                                        <span className="text-[11px] text-slate-500 block">
                                          {medicine.soLanMoiNgay} {vi ? "lần/ngày" : "times/day"}
                                        </span>
                                      )}
                                      {medicine.ghiChuSuDung && (
                                        <span className="text-[11px] text-blue-600 block mt-0.5">
                                          {medicine.ghiChuSuDung}
                                        </span>
                                      )}
                                    </td>
                                    <td className="p-2.5 font-medium text-slate-700">
                                      {medicine.soNgayDung ? `${medicine.soNgayDung} ${vi ? "ngày" : "days"}` : "—"}
                                    </td>
                                    <td className="p-2.5 font-bold text-slate-800">
                                      {medicine.soLuong ?? "—"} {medicine.donVi || ""}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Lời dặn & Tái khám */}
                      {(chiTiet.ketQua.ghiChu || chiTiet.ketQua.ngayTaiKhamDeXuat) && (
                        <div className="rounded-xl bg-amber-50/60 border border-amber-200/80 p-3.5 text-xs text-amber-900 space-y-1.5">
                          {chiTiet.ketQua.ghiChu && (
                            <p>
                              <b className="text-amber-950">{vi ? "Lời dặn của bác sĩ:" : "Doctor's instructions:"} </b>
                              {chiTiet.ketQua.ghiChu}
                            </p>
                          )}
                          {chiTiet.ketQua.ngayTaiKhamDeXuat && (
                            <p className="flex items-center gap-1.5 font-semibold text-amber-950">
                              <CalendarClock size={14} className="text-amber-700" />
                              {vi ? "Hẹn tái khám đề xuất:" : "Suggested follow-up:"}{" "}
                              {formatFullDate(chiTiet.ketQua.ngayTaiKhamDeXuat, lang)}
                            </p>
                          )}
                        </div>
                      )}
                    </section>
                  )}
                  {chiTiet.lichHen.duocHuyDoi && (
                    <form
                      className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2"
                      onSubmit={(event) => void handleReschedule(event)}
                    >
                      <h3 className="font-semibold sm:col-span-2">
                        {vi ? "Đổi sang khung giờ khác" : "Reschedule"}
                      </h3>
                      <label className="grid gap-1 text-xs">
                        {vi
                          ? "Mã ca (hoặc dùng chuyên khoa)"
                          : "Shift ID (or use specialty)"}
                        <input
                          type="number"
                          min="1"
                          inputMode="numeric"
                          aria-label={vi ? "Mã ca" : "Shift ID"}
                          className="border border-slate-300 px-3 py-2 text-sm"
                          value={newShiftId}
                          onChange={(event) =>
                            setNewShiftId(event.target.value)
                          }
                        />
                      </label>
                      {!newShiftId && (
                        <label className="grid gap-1 text-xs">
                          {vi ? "Mã chuyên khoa" : "Specialty ID"}
                          <input
                            required
                            type="number"
                            min="1"
                            inputMode="numeric"
                            aria-label={vi ? "Mã chuyên khoa" : "Specialty ID"}
                            className="border border-slate-300 px-3 py-2 text-sm"
                            value={newSpecialtyId}
                            onChange={(event) =>
                              setNewSpecialtyId(event.target.value)
                            }
                          />
                        </label>
                      )}
                      <label className="grid gap-1 text-xs">
                        <span>{vi ? "Khung giờ bắt đầu *" : "Slot start *"}</span>
                        <DatePicker
                          showTime={{ format: "HH:mm", minuteStep: 5 }}
                          format="DD/MM/YYYY HH:mm"
                          placeholder={vi ? "Chọn ngày và giờ khám" : "Select date & time"}
                          value={newSlot ? dayjs(newSlot) : null}
                          disabledDate={(current) =>
                            current && current.isBefore(dayjs().startOf("day"))
                          }
                          onChange={(val) => {
                            setNewSlot(val ? val.format("YYYY-MM-DDTHH:mm") : "");
                          }}
                          className="w-full px-3 py-2 text-sm border-slate-300 rounded-lg"
                        />
                      </label>
                      <button
                        type="submit"
                        className="self-end bg-emerald-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                        disabled={isRescheduling}
                        aria-busy={isRescheduling}
                        aria-label={
                          isRescheduling
                            ? vi
                              ? "Đang đổi lịch"
                              : "Rescheduling"
                            : vi
                              ? "Xác nhận đổi lịch"
                              : "Confirm reschedule"
                        }
                      >
                        {isRescheduling ? (
                          <Loader2
                            size={16}
                            className="animate-spin"
                            aria-label={vi ? "Đang đổi lịch" : "Rescheduling"}
                          />
                        ) : vi ? (
                          "Xác nhận đổi lịch"
                        ) : (
                          "Confirm reschedule"
                        )}
                      </button>
                    </form>
                  )}
                  <AppointmentReviewSection
                    maPhieuKham={chiTiet.lichHen.maPhieuKham}
                    trangThai={chiTiet.lichHen.trangThai}
                    duocDanhGia={chiTiet.duocDanhGia}
                    danhGia={chiTiet.danhGia}
                    tenBacSi={chiTiet.lichHen.bacSi?.hoTen}
                  />
                  {actionError && (
                    <p id="appointment-action-error" role="alert" className="text-sm text-rose-700">
                      {actionError}
                    </p>
                  )}
              </div>
            ) : (
              <p role="status" className="py-8 text-center text-sm text-slate-500">
                {vi
                  ? "Không tìm thấy chi tiết lịch hẹn."
                  : "Appointment details were not found."}
              </p>
            )}
            </div>
          </section>
        </div>
      )}

      {selectedPhieu && (
        <TicketDetailModal
          maPhieuKham={selectedPhieu}
          linkPhieuKham={
            allAppointments.find((appt) => appt.maPhieuKham === selectedPhieu)
              ?.linkPhieuKham
          }
          onClose={() => {
            setSelectedPhieu(null);
            // The ticket view may have cancelled or rescheduled
            void refetchAllAppointments();
            void refetchListedAppointments();
          }}
          onChangeTicket={(maMoi) => {
            setSelectedPhieu(maMoi, true);
            void refetchAllAppointments();
            void refetchListedAppointments();
          }}
        />
      )}
    </PatientPortal>
  );
}
