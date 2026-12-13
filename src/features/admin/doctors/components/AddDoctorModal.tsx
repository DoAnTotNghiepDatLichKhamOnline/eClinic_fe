import { useId, useRef, useState, type FormEvent } from "react";
import { AlertTriangle, Info, UserPlus, X } from "lucide-react";
import { useDanhSachChuyenKhoa } from "@/hooks/useCatalog";
import { useDiscardGuard } from "@/hooks/useDiscardGuard";
import { DiscardChangesDialog } from "@/shared/components/ui/DiscardChangesDialog";
import type { HoSoBacSiQuanTriResponse } from "@/types/catalog.type";
import {
  ACCOUNT_FIELDS,
  mapCreateDoctorError,
  readAccountFields,
  validateAccountFields,
  type AccountFieldDef,
  type CreateDoctorErrors,
} from "../doctorAccountFields";
import { focusFirstInvalid, readProfileFields, validateProfileFields } from "../doctorProfileFields";
import { useCreateDoctor } from "../hooks/useCreateDoctor";
import type { NotifySuccessFn } from "../hooks/useDoctorPanelFeedback";
import { DoctorProfileFields, PROFILE_INPUT_CLASS } from "./DoctorProfileFields";

interface AddDoctorModalProps {
  vi: boolean;
  onClose: () => void;
  /** After a successful create, with the new doctor's whole profile. */
  onAdded: (created: HoSoBacSiQuanTriResponse) => void;
  notifySuccess: NotifySuccessFn;
}

/** Same card as the edit modal's "Basic Information" and "Bilingual Public Profile". */
const CARD_CLASS =
  "mb-6 rounded-xl border border-slate-200 bg-slate-50/50 p-4 grid gap-3 sm:grid-cols-2";
const CARD_TITLE_CLASS = "font-bold text-xs uppercase tracking-wider text-slate-700 sm:col-span-2";

const PLACEHOLDERS: Partial<Record<AccountFieldDef["name"], string>> = {
  hoTen: "BS. Nguyễn Văn A",
  email: "doctor@eclinic.vn",
  soDienThoai: "0912345678",
  soGiayPhep: "CCHN-12345",
};

/** Moves focus to the first invalid field: the account card first, then the profile sections. */
function focusFirstError(form: HTMLFormElement, errors: CreateDoctorErrors) {
  const account = ACCOUNT_FIELDS.find((field) => errors[field.name]);
  if (account) {
    form.querySelector<HTMLElement>(`[data-field="${account.name}"] :is(input,select)`)?.focus();
  } else {
    focusFirstInvalid(form, errors);
  }
}

/** "Add doctor": the login and the whole bilingual profile in one form and one save. Photos come after. */
export function AddDoctorModal({ vi, onClose, onAdded, notifySuccess }: AddDoctorModalProps) {
  const specialties = useDanhSachChuyenKhoa({ kichThuoc: 100 }).danhSach;
  const { createDoctor } = useCreateDoctor();
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<CreateDoctorErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const guard = useDiscardGuard(dirty, onClose);
  const idPrefix = useId();
  const sectionRef = useRef<HTMLElement>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const account = readAccountFields(values);
    const profile = readProfileFields(values);
    const found: CreateDoctorErrors = {
      ...validateAccountFields(account, vi),
      ...validateProfileFields(profile, vi),
    };
    setErrors(found);
    setAlert(null);
    if (Object.keys(found).length > 0 || account.idChuyenKhoa === null) {
      focusFirstError(form, found);
      return;
    }

    setSaving(true);
    try {
      const result = await createDoctor({
        ...profile,
        ...account,
        idChuyenKhoa: account.idChuyenKhoa,
      });
      notifySuccess(
        result.thongDiep || (vi ? "Thêm bác sĩ thành công" : "Doctor added successfully"),
      );
      setDirty(false);
      onClose();
      if (result.duLieu) onAdded(result.duLieu);
    } catch (cause) {
      // Keep everything typed; show each problem under its field, the rest in the alert.
      const mapped = mapCreateDoctorError(cause, vi);
      setErrors(mapped.fieldErrors);
      setAlert(mapped.message);
      if (Object.keys(mapped.fieldErrors).length > 0) focusFirstError(form, mapped.fieldErrors);
      else sectionRef.current?.scrollTo({ top: 0 });
    } finally {
      setSaving(false);
    }
  };

  const renderAccountField = (field: AccountFieldDef) => {
    const controlId = `${idPrefix}-${field.name}`;
    const errorId = `${controlId}-error`;
    const error = errors[field.name];
    const common = {
      id: controlId,
      name: field.name,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? errorId : undefined,
      "aria-required": field.required || undefined,
      className: PROFILE_INPUT_CLASS,
    };
    return (
      <div
        key={field.name}
        data-field={field.name}
        className="grid content-start gap-1 text-xs font-semibold text-slate-700"
      >
        <label htmlFor={controlId}>
          {vi ? field.label.vi : field.label.en}
          {field.required && (
            <>
              {" "}
              <span className="text-rose-500">*</span>
            </>
          )}
        </label>
        {field.name === "idChuyenKhoa" ? (
          <select {...common} defaultValue="">
            <option value="" disabled>
              {vi ? "-- Chọn chuyên khoa --" : "-- Select specialty --"}
            </option>
            {specialties.map((specialty) => (
              <option key={specialty.id} value={specialty.id}>
                {specialty.tenChuyenKhoa}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...common}
            type={field.name === "email" ? "email" : field.name === "soDienThoai" ? "tel" : "text"}
            autoComplete="off"
            placeholder={PLACEHOLDERS[field.name]}
          />
        )}
        {error && (
          <span id={errorId} className="text-[11px] font-normal text-rose-700">
            {error}
          </span>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4 backdrop-blur-xs">
        <section
          ref={sectionRef}
          role="dialog"
          aria-modal="true"
          aria-label={vi ? "Thêm tài khoản bác sĩ" : "Add Doctor Account"}
          className="max-h-[100dvh] sm:max-h-[90vh] w-full max-w-4xl overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus size={18} className="text-teal-700" aria-hidden="true" />
              <span>{vi ? "Thêm tài khoản bác sĩ" : "Add Doctor Account"}</span>
            </h3>
            <button
              type="button"
              disabled={saving}
              onClick={guard.requestClose}
              aria-label={vi ? "Đóng" : "Close"}
              title={vi ? "Đóng" : "Close"}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>

          <div className="rounded-xl bg-teal-50 border border-teal-200/80 p-3 mb-4 text-xs text-teal-800 flex gap-2">
            <Info size={16} className="mt-0.5 shrink-0 text-teal-700" aria-hidden="true" />
            <div>
              <p className="font-semibold mb-1">
                {vi ? "Thông tin tài khoản:" : "Account credentials:"}
              </p>
              <p>
                {vi
                  ? "Tài khoản dùng mật khẩu ban đầu của phòng khám. Bác sĩ nhận email chào mừng và phải đặt mật khẩu riêng ở lần đăng nhập đầu tiên. Ảnh công tác và ảnh chứng chỉ được thêm sau khi tạo."
                  : "The account uses the clinic's initial password. The doctor receives a welcome email and must set their own password at first sign-in. Work photos and certificate photos are added after the doctor is created."}
              </p>
            </div>
          </div>

          {alert && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
            >
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-600" aria-hidden="true" />
              <p className="min-w-0 flex-1">{alert}</p>
            </div>
          )}

          <form noValidate onChange={() => setDirty(true)} onSubmit={(event) => void submit(event)}>
            <div className={CARD_CLASS}>
              <h3 className={CARD_TITLE_CLASS}>{vi ? "Thông tin cơ bản" : "Basic Information"}</h3>
              {ACCOUNT_FIELDS.map(renderAccountField)}
            </div>

            <div className={CARD_CLASS}>
              <h3 className={CARD_TITLE_CLASS}>
                {vi ? "Hồ sơ giới thiệu song ngữ" : "Bilingual Public Profile"}
              </h3>
              <p className="-mt-2 text-xs text-slate-500 sm:col-span-2">
                {vi ? "Không bắt buộc — có thể bổ sung sau." : "Optional — can be completed later."}
              </p>
              <DoctorProfileFields errors={errors} vi={vi} onEdit={() => setDirty(true)} />
            </div>

            <div className="flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={saving}
                onClick={guard.requestClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                {vi ? "Hủy" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-900 disabled:opacity-50"
              >
                <UserPlus size={14} aria-hidden="true" />
                <span>
                  {saving
                    ? vi
                      ? "Đang xử lý..."
                      : "Creating..."
                    : vi
                      ? "Tạo bác sĩ"
                      : "Create doctor"}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
      <DiscardChangesDialog {...guard.dialog} />
    </>
  );
}
