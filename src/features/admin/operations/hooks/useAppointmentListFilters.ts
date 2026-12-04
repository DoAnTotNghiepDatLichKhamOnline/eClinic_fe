import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "@/shared/context/LanguageContext";
import { toDateKey } from "@/utils/dateFormatting";
import type { KenhDatLich } from "@/types/common.type";
import type {
  DemLichHenQuanTriParams,
  GetLichHenQuanTriParams,
} from "@/types/booking.type";
import {
  APPOINTMENT_BUCKETS,
  isAppointmentBucket,
  isKenhDatLich,
  type AppointmentBucket,
} from "../appointmentLabels";

export type AppointmentRange = "today" | "next7" | "last7" | "month" | "custom";

/** URL params this hook owns; `tab` belongs to the page shell and is never touched. */
export type AppointmentFilterKey =
  | "status"
  | "range"
  | "doctor"
  | "specialty"
  | "channel";

const RANGES: AppointmentRange[] = ["today", "next7", "last7", "month", "custom"];
const PAGE_SIZE = 20;
const MAX_RANGE_DAYS = 366;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const parseId = (value: string | null) => {
  const id = Number(value);
  return value && Number.isInteger(id) && id > 0 ? id : undefined;
};

const parseDateKey = (value: string | null) =>
  value && DATE_KEY.test(value) ? value : undefined;

/** Whole days between two YYYY-MM-DD keys, counted on local dates. */
const daysBetween = (from: string, to: string) => {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return Math.round(
    (new Date(ty, tm - 1, td).getTime() - new Date(fy, fm - 1, fd).getTime()) /
      DAY_MS,
  );
};

function resolveRange(
  range: AppointmentRange,
  from: string | undefined,
  to: string | undefined,
  vi: boolean,
): {
  dateRange: { tuNgay: string; denNgay: string } | null;
  rangeError: string | null;
} {
  const today = new Date();
  const span = (start: Date, end: Date) => ({
    dateRange: { tuNgay: toDateKey(start), denNgay: toDateKey(end) },
    rangeError: null,
  });

  switch (range) {
    case "today":
      return span(today, today);
    case "next7":
      return span(today, addDays(today, 6));
    case "last7":
      return span(addDays(today, -6), today);
    case "month":
      return span(
        new Date(today.getFullYear(), today.getMonth(), 1),
        new Date(today.getFullYear(), today.getMonth() + 1, 0),
      );
    case "custom": {
      if (!from || !to) {
        return {
          dateRange: null,
          rangeError: vi
            ? "Chọn cả ngày bắt đầu và ngày kết thúc."
            : "Choose both a start and an end date.",
        };
      }
      if (from > to) {
        return {
          dateRange: null,
          rangeError: vi
            ? "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc."
            : "The start date must be on or before the end date.",
        };
      }
      if (daysBetween(from, to) + 1 > MAX_RANGE_DAYS) {
        return {
          dateRange: null,
          rangeError: vi
            ? `Mỗi lần chỉ xem được tối đa ${MAX_RANGE_DAYS} ngày.`
            : `You can view at most ${MAX_RANGE_DAYS} days at a time.`,
        };
      }
      return { dateRange: { tuNgay: from, denNgay: to }, rangeError: null };
    }
  }
}

/**
 * Filters of the admin Appointments tab, held in the URL next to `tab` so reloads,
 * links and Back restore the same view. Discrete changes push history; search replaces.
 */
export function useAppointmentListFilters() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [searchParams, setSearchParams] = useSearchParams();

  const statusParam = searchParams.get("status");
  const rangeParam = searchParams.get("range");
  const channelParam = searchParams.get("channel");
  const bucket: AppointmentBucket = isAppointmentBucket(statusParam)
    ? statusParam
    : "all";
  const range: AppointmentRange = RANGES.includes(rangeParam as AppointmentRange)
    ? (rangeParam as AppointmentRange)
    : "today";
  const from = parseDateKey(searchParams.get("from"));
  const to = parseDateKey(searchParams.get("to"));
  const doctorId = parseId(searchParams.get("doctor"));
  const specialtyId = parseId(searchParams.get("specialty"));
  const channel: KenhDatLich | undefined = isKenhDatLich(channelParam)
    ? channelParam
    : undefined;
  const q = searchParams.get("q")?.trim() ?? "";
  const pageNumber = Number(searchParams.get("page"));
  const page =
    Number.isInteger(pageNumber) && pageNumber > 1 ? pageNumber - 1 : 0;

  const { dateRange, rangeError } = useMemo(
    () => resolveRange(range, from, to, vi),
    [range, from, to, vi],
  );

  const countParams: DemLichHenQuanTriParams = useMemo(
    () => ({
      idBacSi: doctorId,
      idChuyenKhoa: specialtyId,
      kenhDat: channel,
      tuKhoa: q || undefined,
    }),
    [doctorId, specialtyId, channel, q],
  );

  const listParams: GetLichHenQuanTriParams = useMemo(
    () => ({
      ...countParams,
      trangThai:
        APPOINTMENT_BUCKETS.find((item) => item.id === bucket)?.statuses ?? [],
      trang: page,
      kichThuoc: PAGE_SIZE,
    }),
    [countParams, bucket, page],
  );

  const hasActiveFilters = [...searchParams.keys()].some((key) => key !== "tab");

  const update = (
    mutate: (next: URLSearchParams) => void,
    options?: { replace?: boolean },
  ) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      mutate(next);
      next.delete("page");
      return next;
    }, options);

  /** Writes several filters as one history entry (e.g. a specialty plus clearing the doctor). */
  const setFilters = (
    patch: Partial<Record<AppointmentFilterKey, string | undefined>>,
  ) =>
    update((next) => {
      (Object.keys(patch) as AppointmentFilterKey[]).forEach((key) => {
        const value = patch[key];
        if (value) next.set(key, value);
        else next.delete(key);
      });
      if ("range" in patch && patch.range !== "custom") {
        next.delete("from");
        next.delete("to");
      }
    });

  const setFilter = (key: AppointmentFilterKey, value: string | undefined) =>
    setFilters({ [key]: value });

  const setCustomRange = (nextFrom: string, nextTo: string) =>
    update((next) => {
      next.set("range", "custom");
      if (nextFrom) next.set("from", nextFrom);
      else next.delete("from");
      if (nextTo) next.set("to", nextTo);
      else next.delete("to");
    });

  const setPage = (nextPage: number) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage > 0) next.set("page", String(nextPage + 1));
      else next.delete("page");
      return next;
    });

  const setSearch = (value: string) =>
    update(
      (next) => {
        if (value) next.set("q", value);
        else next.delete("q");
      },
      { replace: true },
    );

  const resetFilters = () =>
    setSearchParams((prev) => {
      const next = new URLSearchParams();
      const tab = prev.get("tab");
      if (tab) next.set("tab", tab);
      return next;
    });

  return {
    bucket,
    range,
    from,
    to,
    doctorId,
    specialtyId,
    channel,
    q,
    page,
    pageSize: PAGE_SIZE,
    dateRange,
    rangeError,
    listParams,
    countParams,
    hasActiveFilters,
    setFilter,
    setFilters,
    setCustomRange,
    setPage,
    setSearch,
    resetFilters,
  };
}

export type AppointmentListFilters = ReturnType<typeof useAppointmentListFilters>;
