import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "@/shared/context/LanguageContext";
import { toDateKey } from "@/utils/dateFormatting";
import type {
  BoLocDanhGiaQuanTriParams,
  GetDanhGiaQuanTriParams,
  TrangThaiTheoDoiDanhGia,
} from "@/types/booking.type";
import { FOLLOW_UP_STATUSES } from "../reviewLabels";

export type ReviewPeriod = "all" | "7d" | "30d" | "custom";

/** `rstars`: one exact level, or `low` for 1–2 stars. */
export type ReviewStarFilter = "low" | "1" | "2" | "3" | "4" | "5";

/** `rvisibility`: visible (`daAn=false`) or hidden (`daAn=true`) reviews only. */
export type ReviewVisibilityFilter = "shown" | "hidden";

/** URL params this hook owns (all `r`-prefixed); `tab` belongs to the panel and is never touched. */
export type ReviewFilterKey =
  | "rq"
  | "rdoctor"
  | "rspecialty"
  | "rstars"
  | "rperiod"
  | "rfrom"
  | "rto"
  | "rvisibility"
  | "rfollow";

const PERIODS: ReviewPeriod[] = ["all", "7d", "30d", "custom"];
const STAR_FILTERS: ReviewStarFilter[] = ["low", "1", "2", "3", "4", "5"];
const VISIBILITY_FILTERS: ReviewVisibilityFilter[] = ["shown", "hidden"];
const FILTER_KEYS: ReviewFilterKey[] = [
  "rq",
  "rdoctor",
  "rspecialty",
  "rstars",
  "rperiod",
  "rfrom",
  "rto",
  "rvisibility",
  "rfollow",
];
const PAGE_SIZE = 20;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const parseId = (value: string | null) => {
  const id = Number(value);
  return value && Number.isInteger(id) && id > 0 ? id : undefined;
};

const parseDateKey = (value: string | null) =>
  value && DATE_KEY.test(value) ? value : undefined;

/** `low` → [1, 2]; `n` → [n]; nothing → every level. */
const toStarLevels = (stars: ReviewStarFilter | undefined): number[] | undefined =>
  !stars ? undefined : stars === "low" ? [1, 2] : [Number(stars)];

/** Review-date range sent to the API; either end may be open. */
function resolvePeriod(
  period: ReviewPeriod,
  from: string | undefined,
  to: string | undefined,
  vi: boolean,
): { tuNgay?: string; denNgay?: string; rangeError: string | null } {
  const today = new Date();
  switch (period) {
    case "all":
      return { rangeError: null };
    case "7d":
      return { tuNgay: toDateKey(addDays(today, -6)), denNgay: toDateKey(today), rangeError: null };
    case "30d":
      return { tuNgay: toDateKey(addDays(today, -29)), denNgay: toDateKey(today), rangeError: null };
    case "custom":
      if (from && to && from > to) {
        return {
          rangeError: vi
            ? "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc."
            : "The start date must be on or before the end date.",
        };
      }
      return { tuNgay: from, denNgay: to, rangeError: null };
  }
}

/**
 * Filters and page of the admin Reviews tab, held in the URL next to `tab=reviews` so reloads,
 * links and Back from the visit page restore the same view. Discrete changes push history;
 * search replaces it. Every filter change returns to the first page.
 */
export function useReviewFilters() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [searchParams, setSearchParams] = useSearchParams();

  const starsParam = searchParams.get("rstars");
  const periodParam = searchParams.get("rperiod");
  const visibilityParam = searchParams.get("rvisibility");
  const followParam = searchParams.get("rfollow");
  const stars = STAR_FILTERS.includes(starsParam as ReviewStarFilter)
    ? (starsParam as ReviewStarFilter)
    : undefined;
  const visibility = VISIBILITY_FILTERS.includes(visibilityParam as ReviewVisibilityFilter)
    ? (visibilityParam as ReviewVisibilityFilter)
    : undefined;
  const followUp = FOLLOW_UP_STATUSES.includes(followParam as TrangThaiTheoDoiDanhGia)
    ? (followParam as TrangThaiTheoDoiDanhGia)
    : undefined;
  const period: ReviewPeriod = PERIODS.includes(periodParam as ReviewPeriod)
    ? (periodParam as ReviewPeriod)
    : "all";
  const from = parseDateKey(searchParams.get("rfrom"));
  const to = parseDateKey(searchParams.get("rto"));
  const doctorId = parseId(searchParams.get("rdoctor"));
  const specialtyId = parseId(searchParams.get("rspecialty"));
  const q = searchParams.get("rq")?.trim() ?? "";
  const pageNumber = Number(searchParams.get("rpage"));
  const page = Number.isInteger(pageNumber) && pageNumber > 1 ? pageNumber - 1 : 0;

  const { tuNgay, denNgay, rangeError } = useMemo(
    () => resolvePeriod(period, from, to, vi),
    [period, from, to, vi],
  );

  const summaryParams: BoLocDanhGiaQuanTriParams = useMemo(
    () => ({
      idBacSi: doctorId,
      idChuyenKhoa: specialtyId,
      tuNgay,
      denNgay,
      tuKhoa: q || undefined,
      daAn: visibility === undefined ? undefined : visibility === "hidden",
      trangThaiTheoDoi: followUp,
    }),
    [doctorId, specialtyId, tuNgay, denNgay, q, visibility, followUp],
  );

  const listParams: GetDanhGiaQuanTriParams = useMemo(
    () => ({
      ...summaryParams,
      soSao: toStarLevels(stars),
      trang: page,
      kichThuoc: PAGE_SIZE,
    }),
    [summaryParams, stars, page],
  );

  const hasActiveFilters = FILTER_KEYS.some((key) => searchParams.has(key));

  const update = (
    mutate: (next: URLSearchParams) => void,
    options?: { replace?: boolean },
  ) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      mutate(next);
      next.delete("rpage");
      return next;
    }, options);

  /** Writes several filters as one history entry (e.g. a specialty plus clearing the doctor). */
  const setFilters = (patch: Partial<Record<ReviewFilterKey, string | undefined>>) =>
    update((next) => {
      (Object.keys(patch) as ReviewFilterKey[]).forEach((key) => {
        const value = patch[key];
        if (value) next.set(key, value);
        else next.delete(key);
      });
      if ("rperiod" in patch && patch.rperiod !== "custom") {
        next.delete("rfrom");
        next.delete("rto");
      }
    });

  const setFilter = (key: ReviewFilterKey, value: string | undefined) =>
    setFilters({ [key]: value });

  const setCustomRange = (nextFrom: string, nextTo: string) =>
    update((next) => {
      next.set("rperiod", "custom");
      if (nextFrom) next.set("rfrom", nextFrom);
      else next.delete("rfrom");
      if (nextTo) next.set("rto", nextTo);
      else next.delete("rto");
    });

  const setPage = (nextPage: number) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage > 0) next.set("rpage", String(nextPage + 1));
      else next.delete("rpage");
      return next;
    });

  const setSearch = (value: string) =>
    update(
      (next) => {
        if (value) next.set("rq", value);
        else next.delete("rq");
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
    q,
    doctorId,
    specialtyId,
    stars,
    visibility,
    followUp,
    period,
    from,
    to,
    page,
    pageSize: PAGE_SIZE,
    rangeError,
    summaryParams,
    listParams,
    hasActiveFilters,
    setFilter,
    setFilters,
    setCustomRange,
    setPage,
    setSearch,
    resetFilters,
  };
}

export type ReviewFilters = ReturnType<typeof useReviewFilters>;
