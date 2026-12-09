import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/shared/context/AuthContext";
import {
  examDraftKey,
  isExamDraftExpired,
  pruneExamDrafts,
  readExamDraft,
  removeExamDraft,
  writeExamDraft,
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

interface UseExamDraftOptions {
  appointmentId: number;
  ketQuaPhienBan: number | null | undefined;
  /** False for a locked or cancelled visit: no draft is read, and any stored one is deleted. */
  enabled: boolean;
}

/**
 * Local (localStorage) draft of the exam form, per doctor account and appointment.
 * The stored draft is read once, while the form first renders, so a restored draft
 * is on screen from the first paint.
 */
export function useExamDraft({ appointmentId, ketQuaPhienBan, enabled }: UseExamDraftOptions) {
  const { user } = useAuth();
  const key = user?.id ? examDraftKey(user.id, appointmentId) : null;
  const basePhienBan = ketQuaPhienBan ?? null;

  const [state, setState] = useState<ExamDraftState>(() => {
    const stored = key && enabled ? readExamDraft(key) : null;
    if (!stored || isExamDraftExpired(stored)) return EMPTY_STATE;
    return {
      status: stored.basePhienBan === basePhienBan ? "restored" : "stale",
      draft: stored,
      savedAt: stored.savedAt,
    };
  });

  useEffect(() => {
    pruneExamDrafts();
    // A locked or cancelled visit keeps no patient data in the browser.
    if (!enabled && key) removeExamDraft(key);
  }, [enabled, key]);

  const save = useCallback(
    (data: ExamFormSnapshot) => {
      if (!key) return false;
      const draft: ExamDraft = { v: 1, savedAt: new Date().toISOString(), basePhienBan, data };
      const ok = writeExamDraft(key, draft);
      if (ok) setState({ status: "none", draft, savedAt: draft.savedAt });
      return ok;
    },
    [key, basePhienBan],
  );

  /** Applies a stale draft anyway; returns its data for the form. */
  const restore = useCallback(() => {
    if (!state.draft) return null;
    setState((prev) => ({ ...prev, status: "restored" }));
    return state.draft.data;
  }, [state.draft]);

  const discard = useCallback(() => {
    if (key) removeExamDraft(key);
    setState(EMPTY_STATE);
  }, [key]);

  /** Removes the stored draft without touching the form (after a successful save). */
  const clear = useCallback(() => {
    if (key) removeExamDraft(key);
  }, [key]);

  return {
    status: state.status,
    draft: state.draft,
    savedAt: state.savedAt,
    initialSnapshot: state.status === "restored" ? (state.draft?.data ?? null) : null,
    save,
    restore,
    discard,
    clear,
  };
}
