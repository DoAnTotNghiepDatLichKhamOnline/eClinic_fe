import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/shared/context/LanguageContext";
import { notifyAuth } from "@/utils/authNotification";
import { consultationService } from "@/services/consultationService";
import type { BanNhapKhamResponse } from "@/types/consultation.type";
import {
  examDraftQueryKey,
  formatDraftTime,
  removeLegacyLocalDrafts,
  toExamDraft,
  type ExamDraft,
  type ExamFormSnapshot,
} from "../examDraft.utils";

/** `restored`: draft applied to the form. `stale`: saved result changed since; not applied. */
export type ExamDraftStatus = "none" | "restored" | "stale";

interface ExamDraftState {
  status: ExamDraftStatus;
  draft: ExamDraft | null;
  savedAt: string | null;
}

const EMPTY_STATE: ExamDraftState = { status: "none", draft: null, savedAt: null };

const serverMessage = (err: unknown) =>
  (err as { response?: { data?: { thongDiep?: string } } } | null)?.response?.data?.thongDiep;

/**
 * The saved exam draft of an appointment, read fresh on every visit to the exam page
 * (`gcTime: 0`): a draft saved on another device is never hidden by a cached copy.
 * `data` is null when there is no draft.
 */
export function useExamDraftQuery(appointmentId: number, enabled: boolean) {
  return useQuery({
    queryKey: examDraftQueryKey(appointmentId),
    queryFn: async (): Promise<BanNhapKhamResponse | null> =>
      (await consultationService.getBanNhap(appointmentId)).duLieu ?? null,
    enabled,
    gcTime: 0,
    staleTime: 0,
    retry: 1,
    // The form reads the draft once, on first paint; a refetch would change nothing on screen.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

interface UseExamDraftOptions {
  appointmentId: number;
  ketQuaPhienBan: number | null | undefined;
  /** False for a locked or cancelled visit: no draft is shown, and any stored one is deleted. */
  enabled: boolean;
  /** The draft the page loaded before mounting the form; null when there is none. */
  serverDraft: BanNhapKhamResponse | null;
}

/**
 * Server-side draft of the exam form, per appointment. The page loads it before the form
 * mounts, so a restored draft is on screen from the first paint.
 */
export function useExamDraft({
  appointmentId,
  ketQuaPhienBan,
  enabled,
  serverDraft,
}: UseExamDraftOptions) {
  const { lang } = useLanguage();
  const queryClient = useQueryClient();
  const basePhienBan = ketQuaPhienBan ?? null;

  const [state, setState] = useState<ExamDraftState>(() => {
    const stored = enabled ? toExamDraft(serverDraft) : null;
    if (!stored) return EMPTY_STATE;
    return {
      status: stored.basePhienBan === basePhienBan ? "restored" : "stale",
      draft: stored,
      savedAt: stored.savedAt,
    };
  });

  /** Writes the page's draft query, only while the page still holds it (never re-creates it). */
  const setCachedDraft = useCallback(
    (value: BanNhapKhamResponse | null) => {
      const key = examDraftQueryKey(appointmentId);
      if (queryClient.getQueryState(key)) queryClient.setQueryData(key, value);
    },
    [appointmentId, queryClient],
  );

  const hasServerDraft = serverDraft !== null;
  useEffect(() => {
    // One-time hygiene: drafts of the old version stay in the browser with patient data.
    removeLegacyLocalDrafts();
    // A locked or cancelled visit keeps no draft on the server either.
    if (!enabled && hasServerDraft) {
      consultationService.xoaBanNhap(appointmentId).catch(() => undefined);
      setCachedDraft(null);
    }
  }, [enabled, hasServerDraft, appointmentId, setCachedDraft]);

  const saveMutation = useMutation({
    mutationFn: async (data: ExamFormSnapshot) => {
      const res = await consultationService.luuBanNhap(appointmentId, {
        phienBanNen: basePhienBan,
        duLieu: { v: 1, data },
      });
      if (!res.duLieu) throw new Error(res.thongDiep);
      return res.duLieu;
    },
    onSuccess: (saved) => setCachedDraft(saved),
  });

  const discardMutation = useMutation({
    mutationFn: () => consultationService.xoaBanNhap(appointmentId),
    onSuccess: () => setCachedDraft(null),
  });

  /** Saves the form to the server. A silent save (autosave) shows no toast, not even on error. */
  const save = useCallback(
    async (data: ExamFormSnapshot, { silent = false }: { silent?: boolean } = {}) => {
      try {
        const saved = await saveMutation.mutateAsync(data);
        setState({
          status: "none",
          draft: { savedAt: saved.ngayCapNhat, basePhienBan, data },
          savedAt: saved.ngayCapNhat,
        });
        if (!silent) {
          const time = formatDraftTime(saved.ngayCapNhat, lang);
          notifyAuth(
            "info",
            lang === "vi" ? "Lưu tạm thành công" : "Draft saved",
            lang === "vi"
              ? `Đã lưu tạm dữ liệu ca khám lúc ${time}.`
              : `Consultation draft saved at ${time}.`,
          );
        }
        return true;
      } catch (err) {
        if (!silent) {
          notifyAuth(
            "error",
            lang === "vi" ? "Không thể lưu tạm" : "Draft not saved",
            serverMessage(err) ||
              (lang === "vi"
                ? "Không lưu được bản nháp. Kiểm tra kết nối và thử lại."
                : "Could not save the draft. Check your connection and try again."),
          );
        }
        return false;
      }
    },
    [saveMutation.mutateAsync, basePhienBan, lang],
  );

  /** Applies a stale draft anyway; returns its data for the form. */
  const restore = useCallback(() => {
    if (!state.draft) return null;
    setState((prev) => ({ ...prev, status: "restored" }));
    return state.draft.data;
  }, [state.draft]);

  /** Deletes the server draft; on failure keeps it and returns false. */
  const discard = useCallback(async () => {
    try {
      await discardMutation.mutateAsync();
    } catch (err) {
      notifyAuth(
        "error",
        lang === "vi" ? "Không thể bỏ bản nháp" : "Draft not discarded",
        serverMessage(err) ||
          (lang === "vi"
            ? "Không xoá được bản nháp. Kiểm tra kết nối và thử lại."
            : "Could not discard the draft. Check your connection and try again."),
      );
      return false;
    }
    setState(EMPTY_STATE);
    return true;
  }, [discardMutation.mutateAsync, lang]);

  /** After a successful save of the visit: the server already deleted the draft in that request. */
  const clear = useCallback(() => setCachedDraft(null), [setCachedDraft]);

  return {
    status: state.status,
    draft: state.draft,
    savedAt: state.savedAt,
    initialSnapshot: state.status === "restored" ? (state.draft?.data ?? null) : null,
    isSaving: saveMutation.isPending,
    save,
    restore,
    discard,
    clear,
  };
}

interface UseExamDraftAutosaveOptions {
  snapshot: ExamFormSnapshot;
  save: (data: ExamFormSnapshot, options?: { silent?: boolean }) => Promise<boolean>;
  /** False pauses autosave and drops a pending change (read-only visit, stale draft, failed load). */
  active: boolean;
  delayMs?: number;
}

/**
 * Saves the form silently `delayMs` after the last change, skipping content that is
 * already saved. A change still pending when the form unmounts is saved at once.
 */
export function useExamDraftAutosave({
  snapshot,
  save,
  active,
  delayMs = 30_000,
}: UseExamDraftAutosaveOptions) {
  const [initialJson] = useState(() => JSON.stringify(snapshot));
  const baselineRef = useRef(initialJson);
  const pendingRef = useRef<ExamFormSnapshot | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef(save);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const cancel = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    pendingRef.current = null;
  }, []);

  const flush = useCallback(() => {
    const pending = pendingRef.current;
    cancel();
    if (!pending) return;
    const json = JSON.stringify(pending);
    void saveRef.current(pending, { silent: true }).then((ok) => {
      if (ok) baselineRef.current = json;
    });
  }, [cancel]);

  /** Marks `s` as saved; a pending change that differs from it stays scheduled. */
  const rebase = useCallback(
    (s: ExamFormSnapshot) => {
      baselineRef.current = JSON.stringify(s);
      if (!pendingRef.current || JSON.stringify(pendingRef.current) === baselineRef.current) {
        cancel();
      }
    },
    [cancel],
  );

  useEffect(() => {
    if (!active || JSON.stringify(snapshot) === baselineRef.current) {
      cancel();
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    pendingRef.current = snapshot;
    timerRef.current = setTimeout(flush, delayMs);
  }, [snapshot, active, delayMs, cancel, flush]);

  // Leaving the page within the delay still saves the last change; the request outlives the form.
  useEffect(() => () => flush(), [flush]);

  return { cancel, rebase };
}
