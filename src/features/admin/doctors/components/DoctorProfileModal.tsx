import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { useDanhSachChuyenKhoa } from "@/hooks/useCatalog";
import { useDiscardGuard } from "@/hooks/useDiscardGuard";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { DiscardChangesDialog } from "@/shared/components/ui/DiscardChangesDialog";
import type { BacSiQuanTriResponse } from "@/types/catalog.type";
import type { LoaiAnhBacSi } from "@/types/common.type";
import { getLoaiAnhColor, getLoaiAnhLabel } from "@/utils/doctorPhotoType";
import styles from "../../AdminDashboardPage.module.css";
import { useAdminDoctorProfile } from "../hooks/useAdminDoctorProfile";
import type { FailFn, NotifySuccessFn } from "../hooks/useDoctorPanelFeedback";
import { DoctorProfileForm } from "./DoctorProfileForm";

interface DoctorProfileModalProps {
  doctor: BacSiQuanTriResponse;
  vi: boolean;
  onClose: () => void;
  fail: FailFn;
  notifySuccess: NotifySuccessFn;
  /** Opens scrolled to the photos card, e.g. right after the doctor was created. */
  scrollToPhotos?: boolean;
}

const INPUT_CLASS =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500";

export function DoctorProfileModal({
  doctor,
  vi,
  onClose,
  fail,
  notifySuccess,
  scrollToPhotos,
}: DoctorProfileModalProps) {
  const profile = useAdminDoctorProfile(doctor.id);
  const detail = profile.detail;
  const specialties = useDanhSachChuyenKhoa({ kichThuoc: 100 }).danhSach;
  const [uploadType, setUploadType] = useState<LoaiAnhBacSi>("ANH_CONG_VIEC");
  const [deletingPhotoId, setDeletingPhotoId] = useState<number | null>(null);
  const [isDeletingPhoto, setIsDeletingPhoto] = useState(false);
  const [savingBasics, setSavingBasics] = useState(false);
  const [basicsDirty, setBasicsDirty] = useState(false);
  const [profileDirty, setProfileDirty] = useState(false);
  const guard = useDiscardGuard(basicsDirty || profileDirty, onClose);
  const photosRef = useRef<HTMLDivElement>(null);
  const scrolledToPhotos = useRef(false);

  // Once the profile has rendered, so the cards above the photos have their final height.
  useEffect(() => {
    if (!scrollToPhotos || !detail || scrolledToPhotos.current) return;
    scrolledToPhotos.current = true;
    photosRef.current?.scrollIntoView({ block: "start" });
  }, [scrollToPhotos, detail]);

  const saveBasics = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSavingBasics(true);
    try {
      const result = await profile.saveBasics({
        hoTen: String(values.get("hoTen")),
        soDienThoai: String(values.get("soDienThoai") || "") || null,
        idChuyenKhoa: Number(values.get("idChuyenKhoa")),
        soGiayPhep: String(values.get("soGiayPhep") || "") || null,
      });
      setBasicsDirty(false);
      notifySuccess(
        result.thongDiep || (vi ? "Cập nhật thông tin bác sĩ thành công" : "Doctor info updated"),
      );
    } catch (cause) {
      fail(cause, vi ? "Cập nhật thất bại" : "Update failed");
    } finally {
      setSavingBasics(false);
    }
  };

  const uploadPhoto = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const file = values.get("anh");
    if (!(file instanceof File) || !file.size) return;
    try {
      const result = await profile.uploadPhoto(
        file,
        uploadType,
        String(values.get("chuThich") || "") || undefined,
        String(values.get("chuThichEn") || "") || undefined,
      );
      notifySuccess(
        result.thongDiep || (vi ? "Tải lên ảnh thành công" : "Photo uploaded successfully"),
      );
      form.reset();
    } catch (cause) {
      fail(cause, vi ? "Tải ảnh thất bại" : "Upload failed");
    }
  };

  const reorderPhoto = async (index: number, direction: -1 | 1) => {
    if (!detail) return;
    const imageIds = detail.anh.map((image) => image.id);
    const target = index + direction;
    if (target < 0 || target >= imageIds.length) return;
    [imageIds[index], imageIds[target]] = [imageIds[target], imageIds[index]];
    try {
      await profile.reorderPhotos(imageIds);
    } catch (cause) {
      fail(cause);
    }
  };

  const handleConfirmDeletePhoto = async () => {
    if (deletingPhotoId === null) return;
    try {
      setIsDeletingPhoto(true);
      const result = await profile.deletePhoto(deletingPhotoId);
      notifySuccess(
        result.thongDiep || (vi ? "Xóa ảnh thành công" : "Photo deleted successfully"),
      );
      setDeletingPhotoId(null);
    } catch (cause) {
      fail(cause, vi ? "Xóa ảnh thất bại" : "Delete photo failed");
    } finally {
      setIsDeletingPhoto(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-4 backdrop-blur-xs">
        <section
          role="dialog"
          aria-modal="true"
          aria-label={vi ? "Hồ sơ bác sĩ" : "Doctor profile"}
          className="max-h-[100dvh] sm:max-h-[90vh] w-full max-w-4xl overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <span>{detail?.hoTen ?? doctor.hoTen}</span>
                {doctor.maBacSi && (
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    #{doctor.maBacSi}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {vi
                  ? "Hồ sơ chuyên môn & thông tin hiển thị công khai"
                  : "Professional profile & public details"}
              </p>
            </div>
            <button
              type="button"
              onClick={guard.requestClose}
              aria-label={vi ? "Đóng" : "Close"}
              title={vi ? "Đóng" : "Close"}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>
          </div>

          <form
            className="mb-6 rounded-xl border border-slate-200 bg-slate-50/50 p-4 grid gap-3 sm:grid-cols-2"
            onChange={() => setBasicsDirty(true)}
            onSubmit={(event) => void saveBasics(event)}
          >
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 sm:col-span-2">
              {vi ? "Thông tin cơ bản" : "Basic Information"}
            </h3>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">
              <span>{vi ? "Họ và tên bác sĩ *" : "Full Name *"}</span>
              <input
                name="hoTen"
                aria-label="Full name"
                defaultValue={detail?.hoTen ?? doctor.hoTen}
                required
                className={INPUT_CLASS}
              />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">
              <span>{vi ? "Số điện thoại liên hệ" : "Phone Number"}</span>
              <input
                name="soDienThoai"
                aria-label="Phone"
                defaultValue={detail?.soDienThoai ?? ""}
                className={INPUT_CLASS}
              />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">
              <span>{vi ? "Chuyên khoa *" : "Specialty *"}</span>
              <select
                name="idChuyenKhoa"
                aria-label="Specialty"
                defaultValue={detail?.idChuyenKhoa ?? doctor.idChuyenKhoa}
                className={INPUT_CLASS}
              >
                {specialties.map((specialty) => (
                  <option value={specialty.id} key={specialty.id}>
                    {specialty.tenChuyenKhoa}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">
              <span>{vi ? "Số giấy phép hành nghề" : "Medical License"}</span>
              <input
                name="soGiayPhep"
                aria-label="License number"
                defaultValue={detail?.soGiayPhep ?? ""}
                className={INPUT_CLASS}
              />
            </label>
            <div className="sm:col-span-2 flex justify-end pt-1">
              <button className={styles.actionBtnPrimary} type="submit" disabled={savingBasics}>
                {savingBasics
                  ? vi
                    ? "Đang lưu..."
                    : "Saving..."
                  : vi
                    ? "Lưu thông tin cơ bản"
                    : "Save Basic Details"}
              </button>
            </div>
          </form>

          {detail && (
            <DoctorProfileForm
              doctorId={doctor.id}
              detail={detail}
              vi={vi}
              onDirtyChange={setProfileDirty}
              fail={fail}
              notifySuccess={notifySuccess}
            />
          )}

          <div ref={photosRef} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 mb-4">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 mb-3">
              {vi ? "Ảnh công tác & Chứng chỉ" : "Photos & Certificates"}
            </h3>
            <form
              className="mb-4 grid gap-3 sm:grid-cols-4 items-end"
              onSubmit={(event) => void uploadPhoto(event)}
            >
              <label className="grid gap-1 text-xs font-semibold text-slate-700">
                <span>{vi ? "Tập tin ảnh *" : "Photo File *"}</span>
                <input
                  name="anh"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-normal text-slate-800 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700"
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-slate-700">
                <span>{vi ? "Loại ảnh" : "Photo Type"}</span>
                <select
                  value={uploadType}
                  onChange={(event) => setUploadType(event.target.value as LoaiAnhBacSi)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none"
                >
                  <option value="ANH_CONG_VIEC">{vi ? "Ảnh công việc" : "Work Photo"}</option>
                  <option value="CHUNG_CHI">{vi ? "Chứng chỉ y khoa" : "Medical Certificate"}</option>
                  <option value="GIAI_THUONG">
                    {vi ? "Giải thưởng & Danh hiệu" : "Award & Honor"}
                  </option>
                </select>
              </label>
              <label className="grid gap-1 text-xs font-semibold text-slate-700">
                <span>{vi ? "Chú thích (VI)" : "Caption (VI)"}</span>
                <input
                  name="chuThich"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none"
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-slate-700">
                <span>{vi ? "Chú thích (EN)" : "Caption (EN)"}</span>
                <input
                  name="chuThichEn"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-normal text-slate-800 focus:border-teal-500 focus:outline-none"
                />
              </label>
              <div className="sm:col-span-4 flex justify-end">
                <button className={styles.actionBtnPrimary} type="submit">
                  {vi ? "Tải ảnh lên" : "Upload Photo"}
                </button>
              </div>
            </form>

            <div className="grid gap-3 sm:grid-cols-2">
              {(detail?.anh ?? []).map((image, index) => (
                <article
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs"
                  key={image.id}
                >
                  <img
                    src={image.url}
                    alt={image.chuThich ?? ""}
                    className="h-16 w-16 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {image.chuThich || getLoaiAnhLabel(image.loai, vi)}
                    </p>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${getLoaiAnhColor(image.loai).bg} ${getLoaiAnhColor(image.loai).text}`}
                    >
                      {getLoaiAnhLabel(image.loai, vi)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => void reorderPhoto(index, -1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100"
                      title={vi ? "Đưa lên" : "Move up"}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => void reorderPhoto(index, 1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100"
                      title={vi ? "Đưa xuống" : "Move down"}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="rounded p-1 text-rose-600 hover:bg-rose-50 text-xs font-bold"
                      onClick={() => setDeletingPhotoId(image.id)}
                    >
                      {vi ? "Xóa" : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:*:min-h-0 border-t border-slate-200 pt-4 mt-6">
            <button type="button" className={styles.secondaryButton} onClick={guard.requestClose}>
              {vi ? "Đóng" : "Close"}
            </button>
          </div>
        </section>
      </div>
      <DiscardChangesDialog {...guard.dialog} />
      {/* Confirm dialog xóa ảnh bác sĩ */}
      <ConfirmDialog
        isOpen={deletingPhotoId !== null}
        title={vi ? "Xác nhận xóa ảnh hoạt động" : "Confirm Delete Photo"}
        message={
          vi
            ? "Bạn có chắc chắn muốn xóa ảnh này? Thao tác này không thể hoàn tác."
            : "Are you sure you want to delete this photo? This cannot be undone."
        }
        confirmLabel={vi ? "Xóa ảnh" : "Delete Photo"}
        cancelLabel={vi ? "Hủy" : "Cancel"}
        variant="danger"
        isLoading={isDeletingPhoto}
        onConfirm={handleConfirmDeletePhoto}
        onCancel={() => setDeletingPhotoId(null)}
      />
    </>
  );
}
