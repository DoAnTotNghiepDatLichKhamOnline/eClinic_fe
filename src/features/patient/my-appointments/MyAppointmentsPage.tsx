import { Link, Navigate, useSearchParams } from "react-router-dom";
import { DatePicker, Modal } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Calendar,
  List,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Search,
  Stethoscope,
  User,
  CheckCircle,
  Clock3,
  Ban,
  Loader2,
  UserX,
  CalendarPlus,
  RotateCcw,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PatientPortal } from "@/features/patient/PatientPortal";
import type { LichHenCuaToiResponse } from "@/types/booking.type";
import type { TrangThaiLichHen, LocLichHen } from "@/types/common.type";
import { formatFullDateWithWeekday } from "@/utils/dateFormatting";
import { useDanhSachLichHen, useLichSuKham } from "@/hooks/useBooking";
import { formatDateTimeCompact } from "@/utils/dateFormatting";
import {
  buildVisitBookingPath,
  formatSlotRange,
} from "@/features/patient/appointment/appointment.utils";
import { matchesAppointmentSearch } from "@/features/patient/my-appointments/myAppointments.utils";
import { TicketCodeBadge } from "@/features/patient/my-appointments/components/TicketCodeBadge";
import { CancelAppointmentForm } from "@/features/patient/appointment/components/CancelAppointmentForm";
import { VisitResultModal } from "./components/VisitResultModal";
import styles from "./MyAppointmentsPage.module.css";

type TabStatus = "upcoming" | "done" | "cancelled" | "noshow";

const getApptCategory = (status: TrangThaiLichHen): TabStatus => {
  if (status === "DA_HOAN_THANH") return "done";
  if (status === "KHONG_DEN") return "noshow";
  if (
    status === "DA_HUY" ||
    status === "BI_TU_CHOI" ||
    status === "DA_HUY_DO_DOI_LICH" ||
    status === "QUAN_TRI_HUY"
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
  noshow: {
    label: { vi: "Không đến", en: "No-show" },
    cls: styles.badgeNoShow,
    cardCls: styles.appointmentCardNoShow,
    icon: <UserX size={11} />,
  },
};

const DATE_BLOCK_CLASS: Record<TabStatus, string> = {
  upcoming: "",
  done: styles.dateBlockDone,
  cancelled: styles.dateBlockCancelled,
  noshow: styles.dateBlockNoShow,
};

const CALENDAR_APPT_CLASS: Record<TabStatus, string> = {
  upcoming: styles.calendarApptUpcoming,
  done: styles.calendarApptDone,
  cancelled: styles.calendarApptCancelled,
  noshow: styles.calendarApptNoShow,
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
  const calendarFilterFocusKey = useRef("");
  const queryClient = useQueryClient();

  // "Hủy lịch" on an upcoming card: the slip's cancel form in a dialog. The Modal stays mounted and
  // closes through `open`, so antd returns focus to the card's button.
  const [cancelTarget, setCancelTarget] = useState<LichHenCuaToiResponse | null>(null);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isCancelBusy, setIsCancelBusy] = useState(false);
  const openCancel = (appt: LichHenCuaToiResponse) => {
    setCancelTarget(appt);
    setIsCancelOpen(true);
  };
  const closeCancel = () => {
    if (!isCancelBusy) setIsCancelOpen(false);
  };
  const handleCancelled = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["booking", "lich-hen"] }),
      queryClient.invalidateQueries({ queryKey: ["booking", "trang-ca-nhan"] }),
    ]);
    setIsCancelOpen(false);
  };

  // "Kết quả & đánh giá" of a completed visit, deep-linked by ?ticket=<code> (the slip's review link
  // lands here). Opening pushes, so browser Back closes it.
  const selectedTicket = searchParams.get("ticket") || null;
  const setSelectedTicket = useCallback((ticket: string | null) => {
    const nextParams = new URLSearchParams(searchParams);
    if (ticket) {
      nextParams.set("ticket", ticket);
    } else {
      nextParams.delete("ticket");
    }
    setSearchParams(nextParams, { replace: ticket === null });
  }, [searchParams, setSearchParams]);

  // Old "Chi tiết" deep link ?phieu=<code>: the slip page is now the only ticket view.
  const legacyPhieu = searchParams.get("phieu");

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
  // Cancel and reschedule happen on the slip, in another tab, and the app does not refetch on
  // window focus: refresh the lists when the user comes back to this tab.
  useEffect(() => {
    const handleVisible = () => {
      if (document.visibilityState !== "visible") return;
      void refetchAllAppointments();
      void refetchListedAppointments();
      if (activeTab === "done") void refetchHistory();
    };
    document.addEventListener("visibilitychange", handleVisible);
    return () => document.removeEventListener("visibilitychange", handleVisible);
  }, [activeTab, refetchAllAppointments, refetchHistory, refetchListedAppointments]);

  const filtered = useMemo<LichHenCuaToiResponse[]>(
    () =>
      activeTab === "cancelled" || activeTab === "noshow"
        ? appointments.filter(
            (appointment) =>
              getApptCategory(appointment.trangThai) === activeTab,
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
      noshow: allAppointments.filter(
        (appointment) => getApptCategory(appointment.trangThai) === "noshow",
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
      { key: "noshow", label: { vi: "Không đến", en: "No-show" } },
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
    const ticketLabel = appt.maTraCuu || appt.maPhieuKham;
    const slipLink = (variantClass: string) => (
      <Link
        to={`/phieu-kham/${encodeURIComponent(appt.maPhieuKham)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${styles.btnSmall} ${variantClass}`}
        aria-label={
          vi
            ? `Xem phiếu khám ${ticketLabel} (mở trong tab mới)`
            : `View ticket ${ticketLabel} (opens in a new tab)`
        }
      >
        {vi ? "Xem phiếu khám" : "View ticket"}
        <ExternalLink size={12} aria-hidden="true" />
      </Link>
    );
    return (
      <div
        key={appt.maPhieuKham}
        role="listitem"
        className={`${styles.appointmentCard} ${cfg.cardCls}`}
      >
        {/* Date block */}
        <div
          className={`${styles.dateBlock} ${DATE_BLOCK_CLASS[category]}`}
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
          {/* One primary action per card. Upcoming cards may also cancel in place (quiet, secondary);
              reschedule and calendar live on the slip. */}
          {category === "done" ? (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                className={`${styles.btnSmall} ${styles.btnSmallPrimary}`}
                onClick={() => setSelectedTicket(appt.maPhieuKham)}
                aria-label={`${vi ? "Kết quả & đánh giá lượt khám" : "Results & review of visit"} ${ticketLabel}`}
              >
                {vi ? "Kết quả & đánh giá" : "Results & review"}
              </button>
              <Link
                to={buildVisitBookingPath({
                  kind: "followup",
                  maPhieuKham: appt.maPhieuKham,
                  idBacSi: appt.bacSi.id,
                  gio: formatSlotRange(appt.gioBatDauKhung),
                })}
                className={`${styles.btnSmall} ${styles.btnSmallOutline}`}
                aria-label={
                  vi
                    ? `Đặt lịch tái khám theo phiếu ${ticketLabel}`
                    : `Book a follow-up for ${ticketLabel}`
                }
              >
                <CalendarPlus size={12} aria-hidden="true" />
                {vi ? "Đặt lịch tái khám" : "Book follow-up"}
              </Link>
              {slipLink(styles.btnSmallOutline)}
            </div>
          ) : category === "noshow" ? (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <Link
                to={buildVisitBookingPath({
                  kind: "rebook",
                  maPhieuKham: appt.maPhieuKham,
                  idBacSi: appt.bacSi.id,
                })}
                className={`${styles.btnSmall} ${styles.btnSmallPrimary}`}
                aria-label={
                  vi
                    ? `Đặt lại lịch đã lỡ ${ticketLabel} với ${appt.bacSi.hoTen}`
                    : `Rebook missed appointment ${ticketLabel} with ${appt.bacSi.hoTen}`
                }
              >
                <RotateCcw size={12} aria-hidden="true" />
                {vi ? "Đặt lại lịch" : "Rebook"}
              </Link>
              {slipLink(styles.btnSmallOutline)}
            </div>
          ) : category === "upcoming" ? (
            <div className="flex items-center gap-1.5">
              {slipLink(styles.btnSmallPrimary)}
              {appt.duocHuyDoi && (
                <button
                  type="button"
                  className={`${styles.btnSmall} ${styles.btnSmallGhostDanger}`}
                  onClick={() => openCancel(appt)}
                  aria-label={
                    vi
                      ? `Hủy lịch hẹn ${ticketLabel} với ${appt.bacSi.hoTen} lúc ${formatDateTimeCompact(appt.gioKhamDuKien)}`
                      : `Cancel appointment ${ticketLabel} with ${appt.bacSi.hoTen} at ${formatDateTimeCompact(appt.gioKhamDuKien)}`
                  }
                >
                  {vi ? "Hủy lịch" : "Cancel"}
                </button>
              )}
            </div>
          ) : (
            slipLink(styles.btnSmallOutline)
          )}
        </div>
      </div>
    );
  };

  if (legacyPhieu) {
    return <Navigate to={`/phieu-kham/${encodeURIComponent(legacyPhieu)}`} replace />;
  }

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
                            const apptClass =
                              CALENDAR_APPT_CLASS[getApptCategory(appt.trangThai)];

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
      {selectedTicket && (
        <VisitResultModal
          maPhieuKham={selectedTicket}
          onClose={() => setSelectedTicket(null)}
        />
      )}
      <Modal
        open={isCancelOpen}
        onCancel={closeCancel}
        afterClose={() => {
          // After a cancel the card's button is gone, so antd cannot return focus to it.
          if (!document.activeElement || document.activeElement === document.body) {
            document.getElementById("appointments-panel")?.focus();
          }
        }}
        footer={null}
        width={480}
        centered
        destroyOnHidden
        title={
          cancelTarget
            ? `${vi ? "Hủy lịch hẹn" : "Cancel appointment"} ${cancelTarget.maTraCuu || cancelTarget.maPhieuKham}`
            : undefined
        }
      >
        {cancelTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              <strong className="text-slate-800">{cancelTarget.bacSi.hoTen}</strong>
              {" · "}
              {cancelTarget.tenChuyenKhoa}
              {" · "}
              {formatDateTimeCompact(cancelTarget.gioKhamDuKien)}
              {" · "}
              {cancelTarget.hoTenBenhNhan}
            </p>
            <CancelAppointmentForm
              key={cancelTarget.maPhieuKham}
              maPhieuKham={cancelTarget.maPhieuKham}
              isPatientAccount
              variant="dialog"
              onClose={closeCancel}
              onCancelled={handleCancelled}
              onBusyChange={setIsCancelBusy}
            />
          </div>
        )}
      </Modal>
    </PatientPortal>
  );
}
