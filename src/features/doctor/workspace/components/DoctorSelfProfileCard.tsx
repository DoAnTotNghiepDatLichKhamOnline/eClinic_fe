import { useId, useState, type FormEvent } from "react";
import { AlertTriangle, Edit3, RefreshCw, Save, X } from "lucide-react";
import { DoctorProfileFields } from "@/features/admin/doctors/components/DoctorProfileFields";
import {
  SELF_EDITABLE_SECTIONS,
  focusFirstInvalid,
  pickSelfProfileFields,
  readProfileFields,
  validateProfileFields,
  type ProfileFieldErrors,
} from "@/features/admin/doctors/doctorProfileFields";
import { useDiscardGuard } from "@/hooks/useDiscardGuard";
import { DiscardChangesDialog } from "@/shared/components/ui/DiscardChangesDialog";
import type { ApiResponse } from "@/types/common.type";
import type { CapNhatHoSoBacSiToiRequest, HoSoBacSiQuanTriResponse } from "@/types/catalog.type";
import { getApiErrorMessage, isVersionConflict } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";
import styles from "../../DoctorWorkspace.module.css";
import { DoctorSelfProfileView } from "./DoctorSelfProfileView";

interface DoctorSelfProfileCardProps {
  profile: HoSoBacSiQuanTriResponse;
  vi: boolean;
  saveProfile: (body: CapNhatHoSoBacSiToiRequest) => Promise<ApiResponse<HoSoBacSiQuanTriResponse>>;
  refetchProfile: () => Promise<HoSoBacSiQuanTriResponse | null>;
}

/** "Biography & Expertise": the part of the profile the doctor edits, VI and EN side by side. */
export function DoctorSelfProfileCard({ profile, vi, saveProfile, refetchProfile }: DoctorSelfProfileCardProps) {
  const formId = useId();
  const [editing, setEditing] = useState(false);
  // The version the form was opened with, never the live one: a background refetch would
  // otherwise turn an admin's newer save into a silent overwrite.
  const [loadedVersion, setLoadedVersion] = useState(1);
  const [formKey, setFormKey] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [saving, setSaving] = useState(false);
  const guard = useDiscardGuard(dirty, () => setEditing(false));
  const markDirty = () => setDirty(true);

  const resetForm = () => {
    setLoadedVersion(profile.phienBanHoSo ?? 1);
    setFormKey((key) => key + 1);
    setConflict(false);
    setErrors({});
    setDirty(false);
  };

  const startEditing = () => {
    resetForm();
    setEditing(true);
  };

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
      const result = await saveProfile({ phienBan: loadedVersion, ...pickSelfProfileFields(value) });
      notifyAuth("success", result.thongDiep || (vi ? "Cập nhật hồ sơ thành công" : "Profile updated"), "");
      setDirty(false);
      setEditing(false);
    } catch (cause) {
      const fallback = vi ? "Lỗi cập nhật hồ sơ" : "Failed to update profile";
      if (!isVersionConflict(cause)) {
        notifyAuth("error", getApiErrorMessage(cause, fallback), "");
      } else {
        const latest = await refetchProfile();
        // Same version after a 409: the row lock timed out, nobody saved in between. Retryable.
        if (latest && (latest.phienBanHoSo ?? 1) !== loadedVersion) setConflict(true);
        else notifyAuth("error", getApiErrorMessage(cause, fallback), "");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.panel}>
      <div className={`${styles.panelHeading} flex-wrap`}>
        <div>
          <h2>{vi ? "Giới thiệu & Chuyên môn cá nhân" : "Biography & Expertise"}</h2>
          <p>
            {vi
              ? "Thông tin này sẽ được hiển thị công khai tới bệnh nhân khi đặt lịch."
              : "This information will be displayed to patients during appointment booking."}
          </p>
          <div className="mt-1 text-xs text-ink-soft">
            {vi
              ? "Chứng chỉ, giấy phép và học vị do quản trị viên cập nhật."
              : "Certificates, license and degree are updated by an administrator."}
          </div>
        </div>
        {editing ? (
          <div className="flex gap-2">
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={guard.requestClose}
              disabled={saving}
            >
              <X size={15} aria-hidden="true" />
              {vi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="submit"
              form={formId}
              className={styles.primaryButton}
              disabled={saving || conflict}
            >
              <Save size={15} aria-hidden="true" />
              {saving ? (vi ? "Đang lưu..." : "Saving...") : vi ? "Lưu thay đổi" : "Save Changes"}
            </button>
          </div>
        ) : (
          <button type="button" className={styles.secondaryButton} onClick={startEditing}>
            <Edit3 size={15} aria-hidden="true" />
            {vi ? "Chỉnh sửa hồ sơ" : "Edit Profile"}
          </button>
        )}
      </div>

      {editing ? (
        <form
          id={formId}
          key={formKey}
          noValidate
          className="grid gap-3 sm:grid-cols-2"
          onChange={markDirty}
          onSubmit={(event) => void submit(event)}
        >
          {conflict && (
            <div
              role="alert"
              className="flex flex-wrap items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 sm:col-span-2"
            >
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
              <p className="min-w-0 flex-1">
                {vi
                  ? "Hồ sơ vừa được quản trị viên cập nhật. Nội dung bạn nhập vẫn còn — hãy tải bản mới nhất rồi nhập lại thay đổi."
                  : "An administrator just updated this profile. What you typed is still here — load the latest version, then re-enter your changes."}
              </p>
              <button type="button" className={styles.secondaryButton} onClick={resetForm}>
                <RefreshCw size={13} aria-hidden="true" />
                {vi ? "Tải bản mới nhất" : "Load latest version"}
              </button>
            </div>
          )}
          <DoctorProfileFields
            initial={profile}
            sections={SELF_EDITABLE_SECTIONS}
            errors={errors}
            vi={vi}
            onEdit={markDirty}
          />
        </form>
      ) : (
        <DoctorSelfProfileView profile={profile} vi={vi} />
      )}
      <DiscardChangesDialog {...guard.dialog} />
    </section>
  );
}
