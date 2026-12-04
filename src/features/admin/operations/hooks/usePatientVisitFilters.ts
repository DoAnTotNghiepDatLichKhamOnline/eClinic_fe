import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { GetLanKhamQuanTriParams } from "@/types/consultation.type";
import { VISIT_FILTER_PARAMS } from "../visitRoutes";

/** URL params this hook writes; `tab`, `patient`, `ptab` and `pq` are left alone. */
export type VisitFilterKey = "vdoctor" | "vspecialty" | "vfrom" | "vto";

const PAGE_SIZE = 10;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

const parseId = (value: string | null) => {
  const id = Number(value);
  return value && Number.isInteger(id) && id > 0 ? id : undefined;
};

const parseDateKey = (value: string | null) =>
  value && DATE_KEY.test(value) ? value : undefined;

/**
 * Filters of a patient's exam-history list, held in the URL (`v*` params) so Back from a
 * visit page restores them. Filter changes push history and reset the page.
 */
export function usePatientVisitFilters() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [searchParams, setSearchParams] = useSearchParams();

  const doctorId = parseId(searchParams.get("vdoctor"));
  const specialtyId = parseId(searchParams.get("vspecialty"));
  const from = parseDateKey(searchParams.get("vfrom"));
  const to = parseDateKey(searchParams.get("vto"));
  const pageNumber = Number(searchParams.get("vpage"));
  const page =
    Number.isInteger(pageNumber) && pageNumber > 1 ? pageNumber - 1 : 0;

  const rangeError =
    from && to && from > to
      ? vi
        ? "Từ ngày phải trước hoặc bằng đến ngày."
        : "The start date must be on or before the end date."
      : null;

  const params: GetLanKhamQuanTriParams | null = useMemo(
    () =>
      rangeError
        ? null
        : {
            idBacSi: doctorId,
            idChuyenKhoa: specialtyId,
            tuNgay: from,
            denNgay: to,
            trang: page,
            kichThuoc: PAGE_SIZE,
          },
    [rangeError, doctorId, specialtyId, from, to, page],
  );

  const hasActiveFilters = VISIT_FILTER_PARAMS.some(
    (key) => key !== "vpage" && searchParams.has(key),
  );

  /** Writes several filters as one history entry and returns to page 1. */
  const setFilters = (patch: Partial<Record<VisitFilterKey, string | undefined>>) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      (Object.keys(patch) as VisitFilterKey[]).forEach((key) => {
        const value = patch[key];
        if (value) next.set(key, value);
        else next.delete(key);
      });
      next.delete("vpage");
      return next;
    });

  const setPage = (nextPage: number) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage > 0) next.set("vpage", String(nextPage + 1));
      else next.delete("vpage");
      return next;
    });

  const resetFilters = () =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      VISIT_FILTER_PARAMS.forEach((key) => next.delete(key));
      return next;
    });

  return {
    doctorId,
    specialtyId,
    from,
    to,
    page,
    rangeError,
    params,
    hasActiveFilters,
    setFilters,
    setPage,
    resetFilters,
  };
}
