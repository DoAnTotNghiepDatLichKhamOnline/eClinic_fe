import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminBookingService } from "@/services/booking";

const DEBOUNCE_MS = 400;
const PAGE_SIZE = 10;
/** Names and patient codes (BN…) search from 2 characters. */
const MIN_TEXT_LENGTH = 2;
/** Digit-only terms wait for a full phone (10) or CCCD (12); the backend matches CCCD only exactly. */
const MIN_DIGITS = 10;

export const isSearchablePatientTerm = (term: string) =>
  /^\d+$/.test(term) ? term.length >= MIN_DIGITS : term.length >= MIN_TEXT_LENGTH;

/**
 * Debounced lookup of existing patient profiles by name, phone, CCCD or patient code, one small page
 * (GET /api/booking/quan-tri/ho-so-benh-nhan?tuKhoa=). The key sits under ["booking","admin-patients"],
 * so a booking that creates a profile refreshes it.
 */
export function useExistingPatientSearch(term: string) {
  const [debounced, setDebounced] = useState(term.trim());

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(term.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [term]);

  const ready = isSearchablePatientTerm(debounced);
  const query = useQuery({
    queryKey: ["booking", "admin-patients", "lookup", debounced],
    queryFn: () =>
      adminBookingService.getHoSoBenhNhanQuanTri({
        tuKhoa: debounced,
        trang: 0,
        kichThuoc: PAGE_SIZE,
      }),
    enabled: ready,
    staleTime: 30_000,
  });

  return {
    /** The term the results belong to; empty or too short means no search ran. */
    searchedTerm: ready ? debounced : "",
    candidates: ready ? (query.data?.duLieu?.noiDung ?? []) : [],
    total: ready ? (query.data?.duLieu?.tongSoPhanTu ?? 0) : 0,
    isLoading: ready && query.isFetching,
    isError: ready && query.isError,
    /** Still typing: the debounce has not caught up with the box yet. */
    isTyping: term.trim() !== debounced,
    retry: () => void query.refetch(),
  };
}
