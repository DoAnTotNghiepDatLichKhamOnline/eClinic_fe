import { useState, type FormEvent } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import type { HoSoBacSiQuanTriResponse } from "@/types/catalog.type";
import { isVersionConflict } from "@/utils/apiError";
import styles from "../../AdminDashboardPage.module.css";
import {
  focusFirstInvalid,
  readProfileFields,
  validateProfileFields,
  type ProfileFieldErrors,
} from "../doctorProfileFields";
import { useAdminDoctorProfile } from "../hooks/useAdminDoctorProfile";
import type { FailFn, NotifySuccessFn } from "../hooks/useDoctorPanelFeedback";
import { DoctorProfileFields } from "./DoctorProfileFields";

interface DoctorProfileFormProps {
  doctorId: number;
  /** The live detail; read when the form mounts and when the user loads the latest version. */
  detail: HoSoBacSiQuanTriResponse;
  vi: boolean;
  onDirtyChange: (dirty: boolean) => void;
  fail: FailFn;
  notifySuccess: NotifySuccessFn;
}

/** The "Bilingual Public Profile" card. Saves with the version it was loaded with (optimistic locking). */
export function DoctorProfileForm({
  doctorId,
  detail,
  vi,
  onDirtyChange,
  fail,
  notifySuccess,
}: DoctorProfileFormProps) {
  const profile = useAdminDoctorProfile(doctorId);
  // The version the form was loaded with, never the live one: a background refetch would
  // otherwise turn someone else's newer save into a silent overwrite.
  const [loadedVersion, setLoadedVersion] = useState(detail.phienBanHoSo ?? 1);
  const [formKey, setFormKey] = useState(0);
  const [conflict, setConflict] = useState(false);
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [saving, setSaving] = useState(false);
  const failTitle = vi ? "Cập nhật hồ sơ thất bại" : "Profile update failed";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || conflict) return;
    const form = event.currentTarget;
    const value = readProfileFields(new FormData(form));
    const found = validateProfileFields(value, vi);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusFirstInvalid(form, found);
      return;
    }
    setSaving(true);
    try {
      const result = await profile.saveProfile({ phienBan: loadedVersion, ...value });
      setLoadedVersion(result.duLieu?.phienBanHoSo ?? loadedVersion + 1);
      onDirtyChange(false);
      notifySuccess(
        result.thongDiep || (vi ? "Cập nhật hồ sơ bác sĩ thành công" : "Doctor profile updated"),
      );
    } catch (cause) {
      if (!isVersionConflict(cause)) {
        fail(cause, failTitle);
      } else {
        const latest = await profile.refetchDetail();
        // Same version after a 409: the row lock timed out, nobody saved in between. Retryable.
        if (latest && (latest.phienBanHoSo ?? 1) !== loadedVersion) setConflict(true);
        else fail(cause, failTitle);
      }
    } finally {
      setSaving(false);
    }
  };

  const loadLatest = () => {
    setLoadedVersion(detail.phienBanHoSo ?? 1);
    setFormKey((key) => key + 1);
    setConflict(false);
    setErrors({});
    onDirtyChange(false);
  };

  return (
    <form
      key={formKey}
      noValidate
      className="mb-6 rounded-xl border border-slate-200 bg-slate-50/50 p-4 grid gap-3 sm:grid-cols-2"
      onChange={() => onDirtyChange(true)}
      onSubmit={(event) => void submit(event)}
    >
      <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 sm:col-span-2">
        {vi ? "Hồ sơ giới thiệu song ngữ" : "Bilingual Public Profile"}
      </h3>
      {conflict && (
        <div
          role="alert"
          className="sm:col-span-2 flex flex-wrap items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
          <p className="min-w-0 flex-1">
            {vi
              ? "Hồ sơ vừa được người khác cập nhật (có thể là bác sĩ). Nội dung bạn nhập vẫn còn — hãy tải bản mới nhất rồi nhập lại thay đổi."
              : "Someone else (possibly the doctor) just updated this profile. What you typed is still here — load the latest version, then re-enter your changes."}
          </p>
          <button type="button" className={styles.actionBtnOutline} onClick={loadLatest}>
            <RefreshCw size={13} aria-hidden="true" />
            {vi ? "Tải bản mới nhất" : "Load latest version"}
          </button>
        </div>
      )}
      <DoctorProfileFields
        initial={detail}
        errors={errors}
        vi={vi}
        onEdit={() => onDirtyChange(true)}
      />
      <div className="sm:col-span-2 flex justify-end pt-1">
        <button className={styles.actionBtnPrimary} type="submit" disabled={saving || conflict}>
          {saving ? (vi ? "Đang lưu..." : "Saving...") : vi ? "Lưu hồ sơ" : "Save Profile Details"}
        </button>
      </div>
    </form>
  );
}
