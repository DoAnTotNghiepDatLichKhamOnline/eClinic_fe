import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { AlertTriangle, LoaderCircle, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/shared/context/LanguageContext";
import { useThongTinDatLich } from "@/hooks/useBooking";
import { patientBookingService } from "@/services/booking";
import type {
  GioiTinh,
  NguoiThanDaLuuRequest,
  NguoiThanDaLuuResponse,
  QuanHeGiamHo,
} from "@/types/booking.type";
import styles from "./PatientProfilePage.module.css";

type RelativeField =
  | "hoTen"
  | "ngaySinh"
  | "gioiTinh"
  | "soDienThoai"
  | "email"
  | "soBaoHiemYTe"
  | "diaChi"
  | "giamHoHoTen"
  | "giamHoQuanHe"
  | "giamHoSoDienThoai"
  | "giamHoCccd"
  | "giamHoNgaySinh";

type RelativeFormErrors = Partial<Record<RelativeField, string>>;

const quanHeGiamHoOptions: {
  value: QuanHeGiamHo;
  labelVi: string;
  labelEn: string;
}[] = [
  { value: "CHA", labelVi: "Cha", labelEn: "Father" },
  { value: "ME", labelVi: "Mẹ", labelEn: "Mother" },
  {
    value: "NGUOI_GIAM_HO_HOP_PHAP",
    labelVi: "Người giám hộ hợp pháp",
    labelEn: "Legal guardian",
  },
  { value: "KHAC", labelVi: "Khác", labelEn: "Other" },
];

function isGioiTinh(value: string): value is GioiTinh {
  return value === "NAM" || value === "NU" || value === "KHAC";
}

function isQuanHeGiamHo(value: string): value is QuanHeGiamHo {
  return quanHeGiamHoOptions.some((option) => option.value === value);
}

function readFormValue(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "response" in error) {
    const response = error.response;
    if (response && typeof response === "object" && "data" in response) {
      const data = response.data;
      if (data && typeof data === "object" && "thongDiep" in data) {
        const message = data.thongDiep;
        if (typeof message === "string" && message) return message;
      }
    }
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

function validateDate(value: string, today: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    dayjs(value).isValid() &&
    value <= today
  );
}

function getQuanHeLabel(value: QuanHeGiamHo, vi: boolean): string {
  return (
    quanHeGiamHoOptions.find((option) => option.value === value)?.[
      vi ? "labelVi" : "labelEn"
    ] ?? value
  );
}

export function SavedFamilyMembersSection() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const queryClient = useQueryClient();
  const {
    thongTin,
    isLoading,
    isError,
    error: queryError,
    refetch,
  } = useThongTinDatLich();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [guardianEnabled, setGuardianEnabled] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");
  const [formErrors, setFormErrors] = useState<RelativeFormErrors>({});

  const relatives = thongTin?.nguoiThan ?? [];
  const today = dayjs().format("YYYY-MM-DD");

  const saveRelative = async (
    event: React.FormEvent<HTMLFormElement>,
    relative: NguoiThanDaLuuResponse,
  ) => {
    event.preventDefault();
    setActionError("");
    const values = new FormData(event.currentTarget);
    const hoTen = readFormValue(values, "hoTen");
    const ngaySinh = readFormValue(values, "ngaySinh");
    const gioiTinhValue = readFormValue(values, "gioiTinh");
    const soDienThoai = readFormValue(values, "soDienThoai");
    const email = readFormValue(values, "email");
    const soBaoHiemYTe = readFormValue(values, "soBaoHiemYTe");
    const diaChi = readFormValue(values, "diaChi");
    const errors: RelativeFormErrors = {};

    if (!hoTen) {
      errors.hoTen = vi ? "Vui lòng nhập họ tên." : "Full name is required.";
    } else if (hoTen.length > 150) {
      errors.hoTen = vi
        ? "Họ tên không được vượt quá 150 ký tự."
        : "Full name cannot exceed 150 characters.";
    }
    if (!validateDate(ngaySinh, today)) {
      errors.ngaySinh = vi
        ? "Vui lòng chọn ngày sinh hợp lệ, không ở tương lai."
        : "Enter a valid date of birth that is not in the future.";
    }
    if (!isGioiTinh(gioiTinhValue)) {
      errors.gioiTinh = vi ? "Vui lòng chọn giới tính." : "Select a gender.";
    }
    if (!/^0\d{9}$/.test(soDienThoai)) {
      errors.soDienThoai = vi
        ? "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0."
        : "Phone number must be 10 digits and start with 0.";
    }
    if (
      email &&
      (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255)
    ) {
      errors.email = vi
        ? "Vui lòng nhập email hợp lệ (tối đa 255 ký tự)."
        : "Enter a valid email (up to 255 characters).";
    }
    if (soBaoHiemYTe.length > 50) {
      errors.soBaoHiemYTe = vi
        ? "Số thẻ BHYT không được vượt quá 50 ký tự."
        : "Health insurance number cannot exceed 50 characters.";
    }
    if (diaChi.length > 500) {
      errors.diaChi = vi
        ? "Địa chỉ không được vượt quá 500 ký tự."
        : "Address cannot exceed 500 characters.";
    }

    let nguoiGiamHo: NguoiThanDaLuuRequest["nguoiGiamHo"] = null;
    if (guardianEnabled) {
      const giamHoHoTen = readFormValue(values, "giamHoHoTen");
      const giamHoQuanHe = readFormValue(values, "giamHoQuanHe");
      const giamHoSoDienThoai = readFormValue(values, "giamHoSoDienThoai");
      const giamHoCccd = readFormValue(values, "giamHoCccd");
      const giamHoNgaySinh = readFormValue(values, "giamHoNgaySinh");

      if (!giamHoHoTen) {
        errors.giamHoHoTen = vi
          ? "Vui lòng nhập họ tên người giám hộ."
          : "Guardian name is required.";
      } else if (giamHoHoTen.length > 150) {
        errors.giamHoHoTen = vi
          ? "Họ tên người giám hộ không được vượt quá 150 ký tự."
          : "Guardian name cannot exceed 150 characters.";
      }
      if (!isQuanHeGiamHo(giamHoQuanHe)) {
        errors.giamHoQuanHe = vi
          ? "Vui lòng chọn quan hệ."
          : "Select a relationship.";
      }
      if (!/^0\d{9}$/.test(giamHoSoDienThoai)) {
        errors.giamHoSoDienThoai = vi
          ? "Số điện thoại người giám hộ phải gồm 10 chữ số và bắt đầu bằng 0."
          : "Guardian phone number must be 10 digits and start with 0.";
      }
      if (!/^\d{12}$/.test(giamHoCccd)) {
        errors.giamHoCccd = vi
          ? "CCCD người giám hộ phải gồm 12 chữ số."
          : "Guardian ID number must contain 12 digits.";
      }
      if (
        giamHoNgaySinh &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(giamHoNgaySinh) ||
          !dayjs(giamHoNgaySinh).isValid() ||
          giamHoNgaySinh >= today)
      ) {
        errors.giamHoNgaySinh = vi
          ? "Ngày sinh người giám hộ phải là ngày hợp lệ trong quá khứ."
          : "Guardian date of birth must be a valid past date.";
      }

      if (
        giamHoHoTen &&
        giamHoHoTen.length <= 150 &&
        isQuanHeGiamHo(giamHoQuanHe) &&
        /^0\d{9}$/.test(giamHoSoDienThoai) &&
        /^\d{12}$/.test(giamHoCccd) &&
        (!giamHoNgaySinh ||
          (/^\d{4}-\d{2}-\d{2}$/.test(giamHoNgaySinh) &&
            dayjs(giamHoNgaySinh).isValid() &&
            giamHoNgaySinh < today))
      ) {
        nguoiGiamHo = {
          hoTen: giamHoHoTen,
          quanHe: giamHoQuanHe,
          soDienThoai: giamHoSoDienThoai,
          cccd: giamHoCccd,
          ngaySinh: giamHoNgaySinh || null,
        };
      }
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (!isGioiTinh(gioiTinhValue)) return;
    const request: NguoiThanDaLuuRequest = {
      hoTen,
      ngaySinh,
      gioiTinh: gioiTinhValue,
      soDienThoai,
      email: email || null,
      soBaoHiemYTe: soBaoHiemYTe || null,
      diaChi: diaChi || null,
      nguoiGiamHo,
    };

    setSavingId(relative.id);
    try {
      const response = await patientBookingService.capNhatNguoiThan(
        relative.id,
        request,
      );
      if (!response.thanhCong) {
        throw new Error(response.thongDiep);
      }
      setEditingId(null);
      setFormErrors({});
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["booking", "thong-tin-dat-lich"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["booking", "trang-ca-nhan"],
        }),
      ]);
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          vi ? "Không thể cập nhật người thân." : "Could not update relative.",
        ),
      );
    } finally {
      setSavingId(null);
    }
  };

  const removeRelative = async (relative: NguoiThanDaLuuResponse) => {
    if (
      !window.confirm(
        vi
          ? `Xóa ${relative.hoTen} khỏi danh sách người thân đã lưu?`
          : `Remove ${relative.hoTen} from your saved family members?`,
      )
    ) {
      return;
    }
    setActionError("");
    setDeletingId(relative.id);
    try {
      const response = await patientBookingService.xoaNguoiThan(relative.id);
      if (!response.thanhCong) {
        throw new Error(response.thongDiep);
      }
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["booking", "thong-tin-dat-lich"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["booking", "trang-ca-nhan"],
        }),
      ]);
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          vi ? "Không thể xóa người thân." : "Could not remove relative.",
        ),
      );
    } finally {
      setDeletingId(null);
    }
  };

  const fieldError = (key: RelativeField) => formErrors[key];

  return (
    <section className={styles.card} aria-labelledby="saved-family-members-title">
      <div className={styles.cardTitleRow}>
        <div>
          <h2 id="saved-family-members-title" className={styles.cardTitle}>
            {vi ? "Người thân đã lưu" : "Saved family members"}
          </h2>
          {!isLoading && !isError && (
            <p className="mt-1 text-xs text-slate-500">
              {relatives.length}/10 {vi ? "hồ sơ" : "profiles"}
            </p>
          )}
        </div>
        <Link className={styles.btnPrimary} to="/appointment">
          <Plus size={14} />
          {vi ? "Thêm người thân" : "Add relative"}
        </Link>
      </div>

      {actionError && (
        <p role="alert" className="text-sm text-rose-700">
          {actionError}
        </p>
      )}

      {relatives.length >= 10 && !isLoading && !isError && (
        <div className={styles.statusBanner} role="status">
          <AlertTriangle size={16} className={styles.statusIcon} />
          <span>
            {vi
              ? "Đã đủ 10 hồ sơ. Nếu lưu thêm người thân sau khi đặt lịch, hồ sơ ít dùng nhất sẽ bị xóa."
              : "You have 10 saved profiles. Saving another relative after booking will remove the least recently used profile."}
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3" aria-label={vi ? "Đang tải" : "Loading"}>
          <div className="h-14 animate-pulse rounded-md bg-slate-100" />
          <div className="h-14 animate-pulse rounded-md bg-slate-100" />
        </div>
      ) : isError ? (
        <div role="alert" className="space-y-3 text-sm text-rose-700">
          <p>
            {getErrorMessage(
              queryError,
              vi
                ? "Không thể tải danh sách người thân."
                : "Could not load saved family members.",
            )}
          </p>
          <button
            className={styles.btnOutline}
            type="button"
            onClick={() => void refetch()}
          >
            {vi ? "Thử lại" : "Retry"}
          </button>
        </div>
      ) : relatives.length === 0 ? (
        <div className="space-y-2">
          <p className={styles.viewItemEmpty}>
            {vi
              ? "Chưa có người thân đã lưu. Không thể tạo hồ sơ riêng tại đây; hãy đặt lịch cho người thân và bật tùy chọn lưu thông tin khi đặt lịch thành công."
              : "No relatives saved yet. A profile cannot be created here; book an appointment for your relative and enable saving their details when booking."}
          </p>
          <Link className="text-sm font-semibold text-emerald-800 underline" to="/appointment">
            {vi ? "Đi đến trang đặt lịch" : "Go to appointment booking"}
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {relatives.map((relative) => (
            <article
              className="border-b border-slate-200 pb-4 last:border-b-0 last:pb-0"
              key={relative.id}
            >
              {editingId === relative.id ? (
                <form
                  className={styles.fieldsGrid}
                  noValidate
                  onSubmit={(event) => void saveRelative(event, relative)}
                >
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor={`relative-name-${relative.id}`}>
                      {vi ? "Họ tên người thân" : "Relative full name"}
                    </label>
                    <input
                      id={`relative-name-${relative.id}`}
                      name="hoTen"
                      maxLength={150}
                      className={styles.input}
                      defaultValue={relative.hoTen}
                      aria-invalid={Boolean(fieldError("hoTen"))}
                      aria-describedby={fieldError("hoTen") ? `relative-name-error-${relative.id}` : undefined}
                    />
                    {fieldError("hoTen") && (
                      <span id={`relative-name-error-${relative.id}`} className="text-xs text-rose-700">
                        {fieldError("hoTen")}
                      </span>
                    )}
                  </div>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor={`relative-dob-${relative.id}`}>
                      {vi ? "Ngày sinh" : "Date of birth"}
                    </label>
                    <input
                      id={`relative-dob-${relative.id}`}
                      name="ngaySinh"
                      type="date"
                      max={today}
                      className={styles.input}
                      defaultValue={relative.ngaySinh}
                      aria-invalid={Boolean(fieldError("ngaySinh"))}
                      aria-describedby={fieldError("ngaySinh") ? `relative-dob-error-${relative.id}` : undefined}
                    />
                    {fieldError("ngaySinh") && (
                      <span id={`relative-dob-error-${relative.id}`} className="text-xs text-rose-700">
                        {fieldError("ngaySinh")}
                      </span>
                    )}
                  </div>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor={`relative-gender-${relative.id}`}>
                      {vi ? "Giới tính" : "Gender"}
                    </label>
                    <select
                      id={`relative-gender-${relative.id}`}
                      name="gioiTinh"
                      className={styles.select}
                      defaultValue={relative.gioiTinh}
                      aria-invalid={Boolean(fieldError("gioiTinh"))}
                      aria-describedby={fieldError("gioiTinh") ? `relative-gender-error-${relative.id}` : undefined}
                    >
                      <option value="NAM">{vi ? "Nam" : "Male"}</option>
                      <option value="NU">{vi ? "Nữ" : "Female"}</option>
                      <option value="KHAC">{vi ? "Khác" : "Other"}</option>
                    </select>
                    {fieldError("gioiTinh") && (
                      <span id={`relative-gender-error-${relative.id}`} className="text-xs text-rose-700">
                        {fieldError("gioiTinh")}
                      </span>
                    )}
                  </div>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor={`relative-phone-${relative.id}`}>
                      {vi ? "Số điện thoại" : "Phone number"}
                    </label>
                    <input
                      id={`relative-phone-${relative.id}`}
                      name="soDienThoai"
                      type="tel"
                      maxLength={10}
                      className={styles.input}
                      defaultValue={relative.soDienThoai}
                      placeholder="0912345678"
                      aria-invalid={Boolean(fieldError("soDienThoai"))}
                      aria-describedby={fieldError("soDienThoai") ? `relative-phone-error-${relative.id}` : undefined}
                    />
                    {fieldError("soDienThoai") && (
                      <span id={`relative-phone-error-${relative.id}`} className="text-xs text-rose-700">
                        {fieldError("soDienThoai")}
                      </span>
                    )}
                  </div>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor={`relative-email-${relative.id}`}>
                      Email
                    </label>
                    <input
                      id={`relative-email-${relative.id}`}
                      name="email"
                      type="email"
                      maxLength={255}
                      className={styles.input}
                      defaultValue={relative.email ?? ""}
                      placeholder="email@example.com"
                      aria-invalid={Boolean(fieldError("email"))}
                      aria-describedby={fieldError("email") ? `relative-email-error-${relative.id}` : undefined}
                    />
                    {fieldError("email") && (
                      <span id={`relative-email-error-${relative.id}`} className="text-xs text-rose-700">
                        {fieldError("email")}
                      </span>
                    )}
                  </div>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor={`relative-insurance-${relative.id}`}>
                      {vi ? "Số thẻ BHYT" : "Health insurance"}
                    </label>
                    <input
                      id={`relative-insurance-${relative.id}`}
                      name="soBaoHiemYTe"
                      maxLength={50}
                      className={styles.input}
                      defaultValue={relative.soBaoHiemYTe ?? ""}
                      aria-invalid={Boolean(fieldError("soBaoHiemYTe"))}
                      aria-describedby={fieldError("soBaoHiemYTe") ? `relative-insurance-error-${relative.id}` : undefined}
                    />
                    {fieldError("soBaoHiemYTe") && (
                      <span id={`relative-insurance-error-${relative.id}`} className="text-xs text-rose-700">
                        {fieldError("soBaoHiemYTe")}
                      </span>
                    )}
                  </div>
                  <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                    <label className={styles.fieldLabel} htmlFor={`relative-address-${relative.id}`}>
                      {vi ? "Địa chỉ" : "Address"}
                    </label>
                    <input
                      id={`relative-address-${relative.id}`}
                      name="diaChi"
                      maxLength={500}
                      className={styles.input}
                      defaultValue={relative.diaChi ?? ""}
                      aria-invalid={Boolean(fieldError("diaChi"))}
                      aria-describedby={fieldError("diaChi") ? `relative-address-error-${relative.id}` : undefined}
                    />
                    {fieldError("diaChi") && (
                      <span id={`relative-address-error-${relative.id}`} className="text-xs text-rose-700">
                        {fieldError("diaChi")}
                      </span>
                    )}
                  </div>

                  <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={guardianEnabled}
                        onChange={(event) => {
                          setGuardianEnabled(event.target.checked);
                          setFormErrors({});
                        }}
                      />
                      {vi ? "Có thông tin người giám hộ" : "Include guardian information"}
                    </label>
                  </div>
                  {guardianEnabled && (
                    <>
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel} htmlFor={`guardian-name-${relative.id}`}>
                          {vi ? "Họ tên người giám hộ" : "Guardian full name"}
                        </label>
                        <input
                          id={`guardian-name-${relative.id}`}
                          name="giamHoHoTen"
                          maxLength={150}
                          className={styles.input}
                          defaultValue={relative.nguoiGiamHo?.hoTen ?? ""}
                          aria-invalid={Boolean(fieldError("giamHoHoTen"))}
                          aria-describedby={fieldError("giamHoHoTen") ? `guardian-name-error-${relative.id}` : undefined}
                        />
                        {fieldError("giamHoHoTen") && (
                          <span id={`guardian-name-error-${relative.id}`} className="text-xs text-rose-700">
                            {fieldError("giamHoHoTen")}
                          </span>
                        )}
                      </div>
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel} htmlFor={`guardian-relation-${relative.id}`}>
                          {vi ? "Quan hệ" : "Relationship"}
                        </label>
                        <select
                          id={`guardian-relation-${relative.id}`}
                          name="giamHoQuanHe"
                          className={styles.select}
                          defaultValue={relative.nguoiGiamHo?.quanHe ?? "CHA"}
                          aria-invalid={Boolean(fieldError("giamHoQuanHe"))}
                          aria-describedby={fieldError("giamHoQuanHe") ? `guardian-relation-error-${relative.id}` : undefined}
                        >
                          {quanHeGiamHoOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {vi ? option.labelVi : option.labelEn}
                            </option>
                          ))}
                        </select>
                        {fieldError("giamHoQuanHe") && (
                          <span id={`guardian-relation-error-${relative.id}`} className="text-xs text-rose-700">
                            {fieldError("giamHoQuanHe")}
                          </span>
                        )}
                      </div>
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel} htmlFor={`guardian-phone-${relative.id}`}>
                          {vi ? "Số điện thoại người giám hộ" : "Guardian phone"}
                        </label>
                        <input
                          id={`guardian-phone-${relative.id}`}
                          name="giamHoSoDienThoai"
                          type="tel"
                          maxLength={10}
                          className={styles.input}
                          defaultValue={relative.nguoiGiamHo?.soDienThoai ?? ""}
                          placeholder="0912345678"
                          aria-invalid={Boolean(fieldError("giamHoSoDienThoai"))}
                          aria-describedby={fieldError("giamHoSoDienThoai") ? `guardian-phone-error-${relative.id}` : undefined}
                        />
                        {fieldError("giamHoSoDienThoai") && (
                          <span id={`guardian-phone-error-${relative.id}`} className="text-xs text-rose-700">
                            {fieldError("giamHoSoDienThoai")}
                          </span>
                        )}
                      </div>
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel} htmlFor={`guardian-cccd-${relative.id}`}>
                          {vi ? "CCCD người giám hộ" : "Guardian ID number"}
                        </label>
                        <input
                          id={`guardian-cccd-${relative.id}`}
                          name="giamHoCccd"
                          inputMode="numeric"
                          maxLength={12}
                          className={styles.input}
                          defaultValue={relative.nguoiGiamHo?.cccd ?? ""}
                          aria-invalid={Boolean(fieldError("giamHoCccd"))}
                          aria-describedby={fieldError("giamHoCccd") ? `guardian-cccd-error-${relative.id}` : undefined}
                        />
                        {fieldError("giamHoCccd") && (
                          <span id={`guardian-cccd-error-${relative.id}`} className="text-xs text-rose-700">
                            {fieldError("giamHoCccd")}
                          </span>
                        )}
                      </div>
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel} htmlFor={`guardian-dob-${relative.id}`}>
                          {vi ? "Ngày sinh người giám hộ (không bắt buộc)" : "Guardian date of birth (optional)"}
                        </label>
                        <input
                          id={`guardian-dob-${relative.id}`}
                          name="giamHoNgaySinh"
                          type="date"
                          max={dayjs().subtract(1, "day").format("YYYY-MM-DD")}
                          className={styles.input}
                          defaultValue={relative.nguoiGiamHo?.ngaySinh ?? ""}
                          aria-invalid={Boolean(fieldError("giamHoNgaySinh"))}
                          aria-describedby={fieldError("giamHoNgaySinh") ? `guardian-dob-error-${relative.id}` : undefined}
                        />
                        {fieldError("giamHoNgaySinh") && (
                          <span id={`guardian-dob-error-${relative.id}`} className="text-xs text-rose-700">
                            {fieldError("giamHoNgaySinh")}
                          </span>
                        )}
                      </div>
                    </>
                  )}

                  <div className={`${styles.actionBar} ${styles.fullWidth}`}>
                    <button
                      className={styles.btnOutline}
                      type="button"
                      disabled={savingId === relative.id}
                      onClick={() => {
                        setEditingId(null);
                        setFormErrors({});
                        setActionError("");
                      }}
                    >
                      <X size={14} />
                      {vi ? "Hủy" : "Cancel"}
                    </button>
                    <button
                      className={styles.btnPrimary}
                      type="submit"
                      disabled={savingId === relative.id}
                    >
                      {savingId === relative.id ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <Save size={14} />
                      )}
                      {savingId === relative.id
                        ? vi
                          ? "Đang lưu..."
                          : "Saving..."
                        : vi
                          ? "Lưu người thân"
                          : "Save relative"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <strong>{relative.hoTen}</strong>
                    <p className="text-xs text-slate-500">
                      {relative.ngaySinh} · {relative.soDienThoai}
                      {relative.email ? ` · ${relative.email}` : ""}
                    </p>
                    {relative.nguoiGiamHo && (
                      <p className="mt-1 text-xs text-slate-500">
                        {vi ? "Người giám hộ" : "Guardian"}:{" "}
                        {relative.nguoiGiamHo.hoTen} (
                        {getQuanHeLabel(relative.nguoiGiamHo.quanHe, vi)}) ·{" "}
                        {relative.nguoiGiamHo.soDienThoai}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      className={styles.btnOutline}
                      type="button"
                      disabled={deletingId === relative.id}
                      onClick={() => {
                        setEditingId(relative.id);
                        setGuardianEnabled(Boolean(relative.nguoiGiamHo));
                        setActionError("");
                        setFormErrors({});
                      }}
                    >
                      <Pencil size={14} />
                      {vi ? "Sửa" : "Edit"}
                    </button>
                    <button
                      className={styles.btnOutline}
                      type="button"
                      disabled={deletingId === relative.id}
                      onClick={() => void removeRelative(relative)}
                    >
                      {deletingId === relative.id ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                      {vi ? "Xóa" : "Remove"}
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
