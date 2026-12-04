import { useState, useEffect } from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";
import {
  ClipboardList,
  Edit3,
  Save,
  X,
  ShieldCheck,
  AlertTriangle,
  Check,
  ShieldAlert,
  UserRound,
  HeartPulse,
  ChevronRight,
  Settings2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PatientPortal } from "@/features/patient/PatientPortal";
import { AccountInfoSections } from "@/features/patient/account/AccountInfoPage";
import { LanguageToggle } from "@/features/landing/components/header/LanguageToggle";
import { formatFullDate } from "@/utils/dateFormatting";
import { validateCCCD } from "@/utils/formValidators";
import { MyRecordCard } from "./MyRecordCard";
import type { HoSoCuaToiResponse } from "@/types/booking.type";
import type { GioiTinh } from "@/types/common.type";
import {
  useHoSoBenhNhan,
  useBookingActions,
} from "@/hooks/useBooking";
import styles from "./PatientProfilePage.module.css";

const initialForm: HoSoCuaToiResponse = {
  trangThaiLienKet: "CHUA_LIEN_KET",
  cccd: null,
  hoTen: null,
  ngaySinh: null,
  gioiTinh: "NAM",
  soDienThoai: null,
  diaChi: null,
  soBaoHiemYTe: null,
  tienSuBenhLy: null,
};

export function PatientProfilePage() {
  const { lang } = useLanguage();
  const vi = lang === "vi";

  const { hoSo, isLoading } = useHoSoBenhNhan();
  const { capNhatHoSo, isUpdatingHoSo } = useBookingActions();

  const [editing, setEditing] = useState(false);
  const [editingInsurance, setEditingInsurance] = useState(false);
  const [draftInsurance, setDraftInsurance] = useState("");
  const [editingMedicalHistory, setEditingMedicalHistory] = useState(false);
  const [draftMedicalHistory, setDraftMedicalHistory] = useState("");
  const [saved, setSaved] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [cccdError, setCccdError] = useState<string | null>(null);

  /** Shows the server's message: it differs when a typed CCCD was queued for the clinic instead of saved. */
  const showSaved = (thongDiep?: string) => {
    setSavedMessage(thongDiep ?? "");
    setSaved(true);
    setTimeout(() => setSaved(false), thongDiep ? 6000 : 2500);
  };

  const [form, setForm] = useState<HoSoCuaToiResponse>(initialForm);
  const [draft, setDraft] = useState<HoSoCuaToiResponse>(initialForm);

  useEffect(() => {
    if (hoSo) {
      setForm(hoSo);
      setDraft(hoSo);
    }
  }, [hoSo]);

  const handleEdit = () => {
    setDraft({ ...form });
    setEditing(true);
  };

  const handleCancel = () => {
    setEditing(false);
    setDraft({ ...form });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError("");
    // A CCCD already on the record is read-only; a new one must be 12 digits (empty = no change)
    const typedCccd = form.cccd ? form.cccd : (draft.cccd ?? "").trim();
    const errCccd = form.cccd ? null : validateCCCD(typedCccd, lang, true);
    setCccdError(errCccd);
    if (errCccd) return;
    try {
      const updated = await capNhatHoSo({
        cccd: typedCccd || null,
        hoTen: draft.hoTen,
        ngaySinh: draft.ngaySinh,
        gioiTinh: draft.gioiTinh,
        soDienThoai: draft.soDienThoai,
        diaChi: draft.diaChi,
        soBaoHiemYTe: form.soBaoHiemYTe,
        tienSuBenhLy: form.tienSuBenhLy,
      });
      if (!updated?.thanhCong || !updated.duLieu)
        throw new Error(updated?.thongDiep || "Profile update failed");
      setForm(updated.duLieu);
      setEditing(false);
      showSaved(
        typedCccd && !updated.duLieu.cccd ? updated.thongDiep : undefined,
      );
    } catch (error) {
      setSaveError(
        (error as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep ??
          (error instanceof Error
            ? error.message
            : vi
              ? "Không thể lưu hồ sơ."
              : "Could not save profile."),
      );
    }
  };

  const handleEditInsurance = () => {
    setDraftInsurance(form.soBaoHiemYTe || "");
    setEditingInsurance(true);
  };

  const handleCancelInsurance = () => {
    setEditingInsurance(false);
    setDraftInsurance(form.soBaoHiemYTe || "");
  };

  const handleSaveInsurance = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError("");
    try {
      const updated = await capNhatHoSo({
        cccd: form.cccd,
        hoTen: form.hoTen,
        ngaySinh: form.ngaySinh,
        gioiTinh: form.gioiTinh,
        soDienThoai: form.soDienThoai,
        diaChi: form.diaChi,
        soBaoHiemYTe: draftInsurance.trim() || null,
        tienSuBenhLy: form.tienSuBenhLy,
      });
      if (!updated?.thanhCong || !updated.duLieu)
        throw new Error(updated?.thongDiep || "Profile update failed");
      setForm(updated.duLieu);
      setEditingInsurance(false);
      showSaved();
    } catch (error) {
      setSaveError(
        (error as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep ??
          (error instanceof Error
            ? error.message
            : vi
              ? "Không thể lưu số bảo hiểm y tế."
              : "Could not save health insurance."),
      );
    }
  };

  const handleEditMedicalHistory = () => {
    setDraftMedicalHistory(form.tienSuBenhLy || "");
    setEditingMedicalHistory(true);
  };

  const handleCancelMedicalHistory = () => {
    setEditingMedicalHistory(false);
    setDraftMedicalHistory(form.tienSuBenhLy || "");
  };

  const handleSaveMedicalHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError("");
    try {
      const updated = await capNhatHoSo({
        cccd: form.cccd,
        hoTen: form.hoTen,
        ngaySinh: form.ngaySinh,
        gioiTinh: form.gioiTinh,
        soDienThoai: form.soDienThoai,
        diaChi: form.diaChi,
        soBaoHiemYTe: form.soBaoHiemYTe,
        tienSuBenhLy: draftMedicalHistory.trim() || null,
      });
      if (!updated?.thanhCong || !updated.duLieu)
        throw new Error(updated?.thongDiep || "Profile update failed");
      setForm(updated.duLieu);
      setEditingMedicalHistory(false);
      showSaved();
    } catch (error) {
      setSaveError(
        (error as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep ??
          (error instanceof Error
            ? error.message
            : vi
              ? "Không thể lưu tiền sử bệnh lý."
              : "Could not save medical history."),
      );
    }
  };

  const setDraftField = (key: keyof HoSoCuaToiResponse, value: any) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const completionFields = [
    form.cccd,
    form.ngaySinh,
    form.soBaoHiemYTe,
    form.tienSuBenhLy,
  ];
  const completedCount = completionFields.filter(Boolean).length;
  const isComplete = completedCount === completionFields.length;

  return (
    <PatientPortal>
      <div className={styles.page}>
        {/* ─── Page Header ─── */}
        <div className={styles.pageHeader}>
          <div className={styles.pageHeaderIcon}>
            <ClipboardList size={22} />
          </div>
          <div>
            <h1 className={styles.pageTitle}>
              {vi ? "Hồ sơ & tài khoản" : "Profile & account"}
            </h1>
            <p className={styles.pageSubtitle}>
              {vi
                ? "Tài khoản đăng nhập, thông tin người bệnh và hồ sơ khám của bạn ở cùng một nơi"
                : "Your sign-in account, patient details and medical record in one place"}
            </p>
          </div>
        </div>

        {/* ─── My patient record (checklist L) ─── */}
        <MyRecordCard vi={vi} maNguoiBenh={form.maNguoiBenh} />

        {/* ─── Section links ─── */}
        <nav className={styles.sectionNav} aria-label={vi ? "Các mục trên trang" : "Sections on this page"}>
          <a href="#thong-tin-nguoi-benh">{vi ? "Thông tin người bệnh" : "Patient details"}</a>
          <a href="#dang-nhap-bao-mat">{vi ? "Đăng nhập & bảo mật" : "Sign-in & security"}</a>
          <a href="#tuy-chon">{vi ? "Tuỳ chọn" : "Preferences"}</a>
        </nav>

        {/* ═══ Patient section (booking-service) ═══ */}
        <h2 id="thong-tin-nguoi-benh" className={styles.sectionHeading}>
          <HeartPulse size={18} aria-hidden="true" />
          {vi ? "Thông tin người bệnh" : "Patient details"}
        </h2>
        <p className={styles.sectionDesc}>
          {vi
            ? "Thông tin trên hồ sơ khám bệnh của bạn: bác sĩ dùng các thông tin này khi khám."
            : "The details on your medical record that doctors use at your visit."}
        </p>

        {/* ─── Completion banner ─── */}
        <div
          className={`${styles.statusBanner} ${isComplete ? styles.statusBannerComplete : ""}`}
        >
          <span className={styles.statusIcon}>
            {isComplete ? (
              <ShieldCheck size={18} />
            ) : (
              <AlertTriangle size={18} />
            )}
          </span>
          <span>
            {isLoading
              ? vi
                ? "Đang tải dữ liệu hồ sơ..."
                : "Loading profile data..."
              : isComplete
                ? vi
                  ? "Hồ sơ của bạn đã đầy đủ thông tin."
                  : "Your profile is complete."
                : vi
                  ? `Hồ sơ hoàn thành ${completedCount}/${completionFields.length} mục. Vui lòng bổ sung để đặt lịch thuận tiện hơn.`
                  : `Profile ${completedCount}/${completionFields.length} complete. Please fill in the missing fields.`}
          </span>
        </div>

        {saved && (
          <div
            className={`${styles.statusBanner} ${styles.statusBannerComplete}`}
            role="status"
          >
            <Check size={16} />
            {savedMessage ||
              (vi
                ? "Đã lưu hồ sơ bệnh nhân thành công!"
                : "Patient profile saved successfully!")}
          </div>
        )}
        {saveError && (
          <div
            className={`${styles.statusBanner} ${styles.statusBannerError}`}
            role="alert"
          >
            {saveError}
          </div>
        )}

        {/* ─── Personal Identity Card ─── */}
        <div className={styles.card}>
          <div className={styles.cardTitleRow}>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className={styles.cardTitle}>
                {vi ? "Thông tin nhân thân" : "Personal Identity"}
              </h2>
              {form.trangThaiLienKet === "DA_LIEN_KET" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  <ShieldCheck size={12} />
                  {vi ? "Đã liên kết hồ sơ" : "Record linked"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {vi ? "Chưa có hồ sơ" : "No record yet"}
                </span>
              )}
            </div>
            {!editing && (
              <button
                className={styles.btnOutline}
                type="button"
                onClick={handleEdit}
              >
                <Edit3 size={14} />
                {vi ? "Chỉnh sửa" : "Edit"}
              </button>
            )}
          </div>

          {form.trangThaiLienKet === "DA_LIEN_KET" ? (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-900 flex items-start gap-2">
              <ShieldCheck size={16} className="text-emerald-700 shrink-0 mt-0.5" />
              <span>
                {vi
                  ? "Hồ sơ người bệnh đã gắn với tài khoản. Các lượt khám bạn đặt trước đây bằng số điện thoại này, cùng họ tên và ngày sinh, đã có trong Lịch hẹn và Lịch sử khám của bạn."
                  : "Your patient record is linked to this account. Visits you booked earlier with this phone, name and date of birth are in your appointments and history."}
              </span>
            </div>
          ) : (
            <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 flex items-start gap-2">
              <AlertTriangle size={15} className="text-amber-600 shrink-0 mt-0.5" />
              <span>
                {vi
                  ? "Tài khoản chưa có hồ sơ người bệnh. Hồ sơ được tạo khi bạn đặt lịch khám cho chính mình, hoặc điền thông tin kèm số CCCD dưới đây để tạo ngay."
                  : "This account has no patient record yet. One is created when you book a visit for yourself, or fill in your details with your Citizen ID below."}
              </span>
            </div>
          )}

          {editing ? (
            <form onSubmit={handleSave}>
              <div className={styles.fieldsGrid}>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="pp-hoten">
                    {vi ? "Họ và tên" : "Full name"}
                  </label>
                  <input
                    id="pp-hoten"
                    className={styles.input}
                    value={draft.hoTen || ""}
                    onChange={(e) => setDraftField("hoTen", e.target.value)}
                    placeholder="Nguyễn Văn An"
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="pp-cccd">
                    {vi ? "Số CCCD / CMND" : "National ID"}
                  </label>
                  <input
                    id="pp-cccd"
                    className={`${styles.input} ${cccdError ? "border-rose-400 ring-1 ring-rose-200" : ""}`}
                    value={(form.cccd ? form.cccd : draft.cccd) || ""}
                    readOnly={Boolean(form.cccd)}
                    inputMode="numeric"
                    maxLength={12}
                    onChange={(e) => {
                      setDraftField("cccd", e.target.value.replace(/\D/g, ""));
                      if (cccdError) setCccdError(null);
                    }}
                    placeholder="012345678912"
                    aria-describedby="pp-cccd-hint"
                  />
                  {cccdError && (
                    <span className="text-xs text-rose-600" role="alert">
                      {cccdError}
                    </span>
                  )}
                  <span id="pp-cccd-hint" className={styles.fieldHint}>
                    {form.cccd
                      ? vi
                        ? "Số CCCD đã ghi nhận không tự sửa được. Nếu sai, vui lòng báo phòng khám."
                        : "A recorded Citizen ID can't be changed here. If it is wrong, please tell the clinic."
                      : vi
                        ? "12 chữ số. Để trống nếu chưa muốn thêm; bác sĩ cũng sẽ ghi lúc khám."
                        : "12 digits. Leave blank to add it later; the doctor also records it at your visit."}
                  </span>
                  {form.cccdChoDuyet && !form.cccd && (
                    <span className={styles.fieldPending} role="status">
                      {vi
                        ? `Số CCCD ${form.cccdChoDuyet} đã có trong một hồ sơ khác, đang chờ phòng khám xác minh rồi gộp hồ sơ.`
                        : `Citizen ID ${form.cccdChoDuyet} is already on another record and is waiting for the clinic to verify and merge.`}
                    </span>
                  )}
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="pp-dob">
                    {vi ? "Ngày sinh" : "Date of birth"}
                  </label>
                  <DatePicker
                    id="pp-dob"
                    format="DD/MM/YYYY"
                    className={styles.input}
                    value={draft.ngaySinh ? dayjs(draft.ngaySinh, "YYYY-MM-DD") : null}
                    disabledDate={(c) => c && c.isAfter(dayjs())}
                    onChange={(date) =>
                      setDraftField("ngaySinh", date ? date.format("YYYY-MM-DD") : "")
                    }
                    placeholder={vi ? "DD/MM/YYYY" : "DD/MM/YYYY"}
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="pp-gender">
                    {vi ? "Giới tính" : "Gender"}
                  </label>
                  <select
                    id="pp-gender"
                    className={styles.select}
                    value={draft.gioiTinh || "NAM"}
                    onChange={(e) =>
                      setDraftField("gioiTinh", e.target.value as GioiTinh)
                    }
                  >
                    <option value="NAM">{vi ? "Nam" : "Male"}</option>
                    <option value="NU">{vi ? "Nữ" : "Female"}</option>
                    <option value="KHAC">{vi ? "Khác" : "Other"}</option>
                  </select>
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="pp-phone">
                    {vi ? "Số điện thoại" : "Phone number"}
                  </label>
                  <input
                    id="pp-phone"
                    className={styles.input}
                    value={draft.soDienThoai || ""}
                    onChange={(e) =>
                      setDraftField("soDienThoai", e.target.value)
                    }
                  />
                </div>
                <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                  <label className={styles.fieldLabel} htmlFor="pp-address">
                    {vi ? "Địa chỉ" : "Address"}
                  </label>
                  <input
                    id="pp-address"
                    className={styles.input}
                    value={draft.diaChi || ""}
                    onChange={(e) => setDraftField("diaChi", e.target.value)}
                  />
                </div>
              </div>
              <div className={styles.actionBar}>
                <button
                  className={styles.btnOutline}
                  type="button"
                  onClick={handleCancel}
                >
                  <X size={14} />
                  {vi ? "Hủy" : "Cancel"}
                </button>
                <button
                  className={styles.btnPrimary}
                  type="submit"
                  disabled={isUpdatingHoSo}
                >
                  <Save size={14} />
                  {isUpdatingHoSo
                    ? vi
                      ? "Đang lưu..."
                      : "Saving..."
                    : vi
                      ? "Lưu thay đổi"
                      : "Save changes"}
                </button>
              </div>
            </form>
          ) : (
            <div className={styles.viewGrid}>
              {[
                { label: vi ? "Họ và tên" : "Full name", value: form.hoTen },
                {
                  label: vi ? "Số CCCD / CMND" : "National ID",
                  value:
                    form.cccd ||
                    (form.cccdChoDuyet
                      ? vi
                        ? `${form.cccdChoDuyet} (đang chờ phòng khám xác minh)`
                        : `${form.cccdChoDuyet} (waiting for clinic verification)`
                      : null),
                },
                {
                  label: vi ? "Ngày sinh" : "Date of birth",
                  value: form.ngaySinh
                    ? formatFullDate(form.ngaySinh, lang)
                    : "",
                },
                {
                  label: vi ? "Giới tính" : "Gender",
                  value:
                    form.gioiTinh === "NAM"
                      ? vi
                        ? "Nam"
                        : "Male"
                      : form.gioiTinh === "NU"
                        ? vi
                          ? "Nữ"
                          : "Female"
                        : form.gioiTinh === "KHAC"
                          ? vi
                            ? "Khác"
                            : "Other"
                          : "",
                },
                {
                  label: vi ? "Số điện thoại" : "Phone",
                  value: form.soDienThoai,
                },
              ].map((item) => (
                <div className={styles.viewItem} key={item.label}>
                  <span className={styles.viewItemLabel}>{item.label}</span>
                  {item.value ? (
                    <span className={styles.viewItemValue}>{item.value}</span>
                  ) : (
                    <span className={styles.viewItemEmpty}>
                      {vi ? "Chưa cập nhật" : "Not provided"}
                    </span>
                  )}
                </div>
              ))}
              <div className={`${styles.viewItem} ${styles.fullWidth}`}>
                <span className={styles.viewItemLabel}>
                  {vi ? "Địa chỉ" : "Address"}
                </span>
                {form.diaChi ? (
                  <span className={styles.viewItemValue}>{form.diaChi}</span>
                ) : (
                  <span className={styles.viewItemEmpty}>
                    {vi ? "Chưa cập nhật" : "Not provided"}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ─── Insurance Card ─── */}
        <div className={styles.card}>
          <div className={styles.cardTitleRow}>
            <h2 className={styles.cardTitle}>
              {vi ? "Bảo hiểm y tế" : "Health Insurance"}
            </h2>
            {!editingInsurance && (
              <button
                className={styles.btnOutline}
                type="button"
                onClick={handleEditInsurance}
              >
                <Edit3 size={14} />
                {vi ? "Cập nhật" : "Update"}
              </button>
            )}
          </div>
          {editingInsurance ? (
            <form onSubmit={handleSaveInsurance}>
              <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                <label className={styles.fieldLabel} htmlFor="pp-insurance-input">
                  {vi ? "Mã số thẻ Bảo hiểm Y tế" : "Health Insurance Number"}
                </label>
                <input
                  id="pp-insurance-input"
                  className={styles.input}
                  maxLength={15}
                  value={draftInsurance}
                  onChange={(e) =>
                    setDraftInsurance(e.target.value.replace(/\s+/g, "").toUpperCase())
                  }
                  placeholder="DN4797912345601"
                />
                <span style={{ fontSize: "11px", color: "var(--ink-soft)" }}>
                  {vi
                    ? "Mã thẻ 15 ký tự. Để trống nếu bạn không có hoặc muốn gỡ thẻ BHYT."
                    : "15-character card number. Leave blank if you don't have health insurance."}
                </span>
              </div>
              <div className={styles.actionBar}>
                <button
                  className={styles.btnOutline}
                  type="button"
                  onClick={handleCancelInsurance}
                >
                  <X size={14} />
                  {vi ? "Hủy" : "Cancel"}
                </button>
                <button
                  className={styles.btnPrimary}
                  type="submit"
                  disabled={isUpdatingHoSo}
                >
                  <Save size={14} />
                  {isUpdatingHoSo
                    ? vi
                      ? "Đang lưu..."
                      : "Saving..."
                    : vi
                      ? "Lưu BHYT"
                      : "Save Insurance"}
                </button>
              </div>
            </form>
          ) : form.soBaoHiemYTe ? (
            <div className={styles.insuranceCard}>
              <div className={styles.insuranceLogo}>
                <ShieldCheck size={20} />
              </div>
              <div className={styles.insuranceInfo}>
                <div className={styles.insuranceName}>
                  {vi ? "Bảo hiểm Y tế Quốc gia" : "National Health Insurance"}
                </div>
                <div className={styles.insuranceNumber}>
                  {form.soBaoHiemYTe}
                </div>
                <div className={styles.insuranceExpiry}>
                  {vi ? "Thẻ còn hiệu lực" : "Card is active"}
                </div>
              </div>
            </div>
          ) : (
            <span className={styles.viewItemEmpty}>
              {vi
                ? "Chưa cập nhật số bảo hiểm y tế. Nhấn 'Cập nhật' để điền số thẻ."
                : "No health insurance number provided. Click 'Update' to enter."}
            </span>
          )}
        </div>

        {/* ─── Medical History Card ─── */}
        <div className={styles.card}>
          <div className={styles.cardTitleRow}>
            <h2 className={styles.cardTitle}>
              {vi ? "Tiền sử bệnh lý" : "Medical History"}
            </h2>
            {!editingMedicalHistory && (
              <button
                className={styles.btnOutline}
                type="button"
                onClick={handleEditMedicalHistory}
              >
                <Edit3 size={14} />
                {vi ? "Cập nhật" : "Update"}
              </button>
            )}
          </div>
          {editingMedicalHistory ? (
            <form onSubmit={handleSaveMedicalHistory}>
              <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                <label className={styles.fieldLabel} htmlFor="pp-history">
                  {vi
                    ? "Tiền sử bệnh lý, dị ứng & bệnh mạn tính"
                    : "Medical history, allergies & chronic conditions"}
                </label>
                <textarea
                  id="pp-history"
                  className={styles.textarea}
                  rows={4}
                  maxLength={5000}
                  value={draftMedicalHistory}
                  onChange={(e) => setDraftMedicalHistory(e.target.value)}
                  placeholder={
                    vi
                      ? "Mô tả các bệnh lý nền, tiền sử phẫu thuật, dị ứng thuốc (penicillin, aspirin...)..."
                      : "Describe chronic conditions, past surgeries, drug allergies..."
                  }
                />
                <span style={{ fontSize: "11px", color: "var(--ink-soft)" }}>
                  {vi
                    ? "Tối đa 5.000 ký tự. Giúp bác sĩ đưa ra phác đồ điều trị chính xác hơn."
                    : "Up to 5,000 characters. Helps doctors provide accurate care plans."}
                </span>
              </div>
              <div className={styles.actionBar}>
                <button
                  className={styles.btnOutline}
                  type="button"
                  onClick={handleCancelMedicalHistory}
                >
                  <X size={14} />
                  {vi ? "Hủy" : "Cancel"}
                </button>
                <button
                  className={styles.btnPrimary}
                  type="submit"
                  disabled={isUpdatingHoSo}
                >
                  <Save size={14} />
                  {isUpdatingHoSo
                    ? vi
                      ? "Đang lưu..."
                      : "Saving..."
                    : vi
                      ? "Lưu bệnh sử"
                      : "Save History"}
                </button>
              </div>
            </form>
          ) : form.tienSuBenhLy ? (
            <p
              className={styles.viewItemValue}
              style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}
            >
              {form.tienSuBenhLy}
            </p>
          ) : (
            <span className={styles.viewItemEmpty}>
              {vi
                ? "Chưa cập nhật tiền sử bệnh lý. Nhấn 'Cập nhật' để bổ sung thông tin."
                : "No medical history provided. Click 'Update' to add details."}
            </span>
          )}
        </div>

        {/* ═══ Sign-in & security section (identity-service) ═══ */}
        <h2 id="dang-nhap-bao-mat" className={styles.sectionHeading}>
          <UserRound size={18} aria-hidden="true" />
          {vi ? "Đăng nhập & bảo mật" : "Sign-in & security"}
        </h2>
        <p className={styles.sectionDesc}>
          {vi
            ? "Họ tên, số điện thoại và email dùng để đăng nhập và nhận thông báo; mỗi mục lưu riêng."
            : "The name, phone and email you sign in with and receive notices at; each item saves on its own."}
        </p>
        <AccountInfoSections />
        <div className={styles.card}>
          <div className={styles.linkRow}>
            <span className="inline-flex items-center gap-2">
              <ShieldAlert size={16} aria-hidden="true" />
              {vi
                ? "Thiết bị đang đăng nhập: xem và đăng xuất các phiên khác"
                : "Signed-in devices: view and sign out other sessions"}
            </span>
            <Link to="/patient/sessions" className={styles.btnOutline}>
              {vi ? "Quản lý thiết bị" : "Manage devices"}
              <ChevronRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* ═══ Preferences ═══ */}
        <h2 id="tuy-chon" className={styles.sectionHeading}>
          <Settings2 size={18} aria-hidden="true" />
          {vi ? "Tuỳ chọn" : "Preferences"}
        </h2>
        <div className={styles.card}>
          <div className={styles.linkRow}>
            <span>
              {vi
                ? "Ngôn ngữ hiển thị và email thông báo"
                : "Display language and notification emails"}
            </span>
            <LanguageToggle />
          </div>
        </div>
      </div>
    </PatientPortal>
  );
}
