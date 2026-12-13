import { type FormEvent, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { adminBookingService as bookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { DateField } from "@/shared/components/ui/DateField";
import { DiscardChangesDialog } from "@/shared/components/ui/DiscardChangesDialog";
import { useOverlayDismiss } from "@/hooks/useOverlayDismiss";
import { useDiscardGuard } from "@/hooks/useDiscardGuard";
import { toDateKey } from "@/utils/dateFormatting";
import { PatientAppointmentsList } from "./PatientAppointmentsList";
import { PatientVisitHistoryTab } from "./visits/PatientVisitHistoryTab";
import styles from "../../AdminDashboardPage.module.css";
import { X } from "lucide-react";

type PatientModalTab = "profile" | "history";

const modalTabClass = (active: boolean) =>
  `-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 pb-2.5 text-sm font-semibold transition cursor-pointer ${
    active
      ? "border-teal-600 text-teal-700"
      : "border-transparent text-slate-500 hover:text-slate-800"
  }`;

interface PatientDetailModalProps {
  patientId: number;
  onClose: () => void;
  onSaved?: (message: string) => void;
  onError?: (cause: unknown) => void;
  /** Số CCCD vừa nhập thuộc hồ sơ khác: hồ sơ này đã gộp vào hồ sơ {@code newId}. */
  onMerged?: (newId: number) => void;
}

export function PatientDetailModal({
  patientId,
  onClose,
  onSaved,
  onError,
  onMerged,
}: PatientDetailModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const client = useQueryClient();
  const [modalMessage, setModalMessage] = useState("");
  const [modalError, setModalError] = useState("");
  // Profile edits not saved yet: a backdrop click or Escape asks before throwing them away.
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  // DOB picked in the form; null = show the stored value.
  const [dob, setDob] = useState<string | null>(null);
  const guard = useDiscardGuard(dirty, onClose);
  const backdrop = useOverlayDismiss({ onDismiss: guard.requestClose, disabled: saving });
  const [searchParams, setSearchParams] = useSearchParams();
  // The tab lives in the URL (`ptab`) so Back from a visit page reopens it.
  const activeTab: PatientModalTab =
    searchParams.get("ptab") === "history" ? "history" : "profile";
  const setActiveTab = (tab: PatientModalTab) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tab === "history") next.set("ptab", "history");
      else next.delete("ptab");
      return next;
    });

  const patientDetailQuery = useQuery({
    queryKey: ["booking", "admin-patient-detail", patientId],
    queryFn: () => bookingService.getChiTietHoSoBenhNhanQuanTri(patientId),
  });

  const savePatient = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const result = await bookingService.suaHoSoBenhNhanQuanTri(patientId, {
        hoTen: String(values.get("hoTen") || "").trim(),
        ngaySinh: String(values.get("ngaySinh") || "") || null,
        gioiTinh: String(values.get("gioiTinh") || "NAM") as
          | "NAM"
          | "NU"
          | "KHAC",
        soDienThoai: String(values.get("soDienThoai") || "") || null,
        diaChi: String(values.get("diaChi") || "") || null,
        soBaoHiemYTe: String(values.get("soBaoHiemYTe") || "") || null,
        cccd: String(values.get("cccd") || "") || null,
      });
      if (!result.thanhCong) throw new Error(result.thongDiep);
      setDirty(false);
      setModalMessage(result.thongDiep);
      setModalError("");
      onSaved?.(result.thongDiep);
      // Gộp vào hồ sơ đang giữ số CCCD: backend trả hồ sơ đó (id khác hồ sơ đang mở)
      const savedId = (result.duLieu as { id?: number } | null | undefined)?.id;
      const mergedId = savedId != null && savedId !== patientId ? savedId : null;
      await client.invalidateQueries({
        queryKey: ["booking", "admin-patient-detail", mergedId ?? patientId],
      });
      await client.invalidateQueries({
        queryKey: ["booking", "admin-patients"],
      });
      if (mergedId != null) {
        await client.invalidateQueries({
          queryKey: ["booking", "admin-patient-merge"],
        });
        onMerged?.(mergedId);
      }
    } catch (cause) {
      const errMsg =
        (cause as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep ??
        (cause instanceof Error
          ? cause.message
          : vi
            ? "Thao tác thất bại."
            : "The operation failed.");
      setModalError(errMsg);
      setModalMessage("");
      onError?.(cause);
    } finally {
      setSaving(false);
    }
  };

  const rawData = patientDetailQuery.data?.duLieu as any;
  const patient = (rawData?.hoSo ?? rawData) || {};

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4 backdrop-blur-xs animate-fade-in"
      {...backdrop}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={vi ? "Chi tiết hồ sơ bệnh nhân" : "Patient profile detail"}
        className="flex flex-col max-h-[100dvh] sm:max-h-[90vh] w-full max-w-3xl rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl border border-slate-100 overflow-hidden"
      >
        <div className="flex-shrink-0 sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-4 bg-white/95 backdrop-blur-xs">
          <div>
            <h2 className="text-xl font-bold text-slate-900 font-display">
              {patient.hoTen ?? (vi ? "Hồ sơ bệnh nhân" : "Patient profile")}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {vi ? "Mã hồ sơ bệnh nhân:" : "Patient record ID:"} #{patientId}
              {patient.maNguoiBenh && (
                <>
                  {" · "}
                  {vi ? "Mã người bệnh:" : "Patient record code:"}{" "}
                  <span className="font-mono font-semibold text-slate-700">{patient.maNguoiBenh}</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            aria-label={vi ? "Đóng" : "Close"}
          >
            <X size={20} />
          </button>
        </div>

        <div
          role="tablist"
          aria-label={vi ? "Hồ sơ bệnh nhân" : "Patient profile"}
          className="flex flex-shrink-0 gap-2 border-b border-slate-200 px-4 sm:px-6 max-sm:overflow-x-auto max-sm:overflow-y-hidden pt-3"
        >
          {([
            { id: "profile", label: vi ? "Thông tin hồ sơ" : "Profile" },
            { id: "history", label: vi ? "Lịch sử khám" : "Exam history" },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`patient-modal-tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls={`patient-modal-panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={modalTabClass(activeTab === tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "history" && (
          <div
            role="tabpanel"
            id="patient-modal-panel-history"
            aria-labelledby="patient-modal-tab-history"
            className="flex-1 overflow-y-auto min-h-0 overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6"
          >
            <PatientVisitHistoryTab patientId={patientId} />
          </div>
        )}

        {/* Kept mounted while hidden so unsaved form edits survive a tab switch. */}
        <div
          role="tabpanel"
          id="patient-modal-panel-profile"
          aria-labelledby="patient-modal-tab-profile"
          hidden={activeTab !== "profile"}
          className="flex-1 overflow-y-auto min-h-0 overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 space-y-6"
        >
          {modalError && (
            <p role="alert" className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
              {modalError}
            </p>
          )}
          {modalMessage && (
            <p role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-medium text-emerald-800">
              {modalMessage}
            </p>
          )}

          {patientDetailQuery.isLoading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              {vi ? "Đang tải thông tin hồ sơ..." : "Loading patient record..."}
            </div>
          ) : patientDetailQuery.data?.duLieu ? (
            <form
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
              onSubmit={(event) => void savePatient(event)}
              onChange={() => setDirty(true)}
            >
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>{vi ? "Họ và tên bệnh nhân" : "Full Name"} <span className="text-rose-500">*</span></span>
                <input
                  name="hoTen"
                  type="text"
                  required
                  defaultValue={patient.hoTen ?? ""}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </label>

              <div className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <label htmlFor="patient-detail-dob">{vi ? "Ngày sinh" : "Date of Birth"}</label>
                <DateField
                  id="patient-detail-dob"
                  value={dob ?? patient.ngaySinh ?? ""}
                  max={toDateKey(new Date())}
                  onChange={(value) => {
                    setDob(value);
                    setDirty(true);
                  }}
                  className="w-full"
                />
                {/* The form is read with FormData on submit. */}
                <input type="hidden" name="ngaySinh" value={dob ?? patient.ngaySinh ?? ""} />
              </div>

              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>{vi ? "Giới tính" : "Gender"}</span>
                <select
                  name="gioiTinh"
                  defaultValue={patient.gioiTinh ?? "NAM"}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="NAM">{vi ? "Nam" : "Male"}</option>
                  <option value="NU">{vi ? "Nữ" : "Female"}</option>
                  <option value="KHAC">{vi ? "Khác" : "Other"}</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>{vi ? "Số điện thoại liên hệ" : "Phone Number"}</span>
                <input
                  name="soDienThoai"
                  type="tel"
                  defaultValue={patient.soDienThoai ?? ""}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>{vi ? "Số CCCD / Định danh cá nhân" : "National ID / Citizen ID"}</span>
                <input
                  name="cccd"
                  type="text"
                  defaultValue={patient.cccd ?? (patient as any).soCccdGoc ?? ""}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>{vi ? "Số thẻ Bảo hiểm y tế (BHYT)" : "Health Insurance Card"}</span>
                <input
                  name="soBaoHiemYTe"
                  type="text"
                  maxLength={15}
                  placeholder="DN4797912345601"
                  defaultValue={patient.soBaoHiemYTe ?? ""}
                  onInput={(e) => {
                    e.currentTarget.value = e.currentTarget.value.replace(/\s+/g, "").toUpperCase();
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">
                <span>{vi ? "Địa chỉ thường trú" : "Residential Address"}</span>
                <input
                  name="diaChi"
                  type="text"
                  defaultValue={patient.diaChi ?? ""}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </label>

              <div className="sm:col-span-2 flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className={styles.actionBtnOutline}
                >
                  {vi ? "Đóng" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={styles.actionBtnPrimary}
                >
                  {saving
                    ? vi
                      ? "Đang lưu..."
                      : "Saving..."
                    : vi
                      ? "Lưu thay đổi hồ sơ"
                      : "Save Changes"}
                </button>
              </div>
            </form>
          ) : null}

          <PatientAppointmentsList
            patientId={patientId}
            onMessage={(text) => {
              setModalMessage(text);
              setModalError("");
            }}
            onError={(text) => {
              setModalError(text);
              setModalMessage("");
            }}
          />
        </div>
      </section>
      <DiscardChangesDialog {...guard.dialog} />
    </div>
  );
}
