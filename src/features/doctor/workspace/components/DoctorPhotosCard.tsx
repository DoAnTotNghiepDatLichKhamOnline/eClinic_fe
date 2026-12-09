import { useRef, useState, type ChangeEvent } from "react";
import { CheckCircle2, Image as ImageIcon, Pencil, Trash2, UploadCloud } from "lucide-react";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import type { AnhBacSiResponse } from "@/types/catalog.type";
import type { LoaiAnhBacSi } from "@/types/common.type";
import type { Lang } from "@/types/i18n";
import { getLoaiAnhColor, getLoaiAnhLabel } from "@/utils/doctorPhotoType";
import styles from "../../DoctorWorkspace.module.css";
import { useDoctorPhotoActions } from "../hooks/useDoctorPhotoActions";
import { EditDoctorPhotoModal } from "./EditDoctorPhotoModal";

interface DoctorPhotosCardProps {
  photos: AnhBacSiResponse[];
  lang: Lang;
}

/** The doctor's work, certificate and award photos: upload, edit caption and category, delete. */
export function DoctorPhotosCard({ photos, lang }: DoctorPhotosCardProps) {
  const vi = lang === "vi";
  const actions = useDoctorPhotoActions(lang);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadType, setUploadType] = useState<LoaiAnhBacSi>("ANH_CONG_VIEC");
  const [caption, setCaption] = useState("");
  const [editingPhoto, setEditingPhoto] = useState<AnhBacSiResponse | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (await actions.uploadPhoto(file, caption, uploadType)) {
      setCaption("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const confirmDelete = async () => {
    if (deletingId === null) return;
    await actions.deletePhoto(deletingId);
    setDeletingId(null);
  };

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeading}>
        <div>
          <h2>{vi ? "Hình ảnh hoạt động & Phòng khám" : "Work & Clinic Photos"}</h2>
          <p>
            {vi
              ? "Thêm hình ảnh hoạt động chuyên môn, phòng làm việc để bệnh nhân tin cậy hơn."
              : "Upload photos of clinical work and practice to build patient trust."}
          </p>
        </div>
      </div>

      <div className="my-3.5 grid gap-2.5 rounded-lg border border-dashed border-line bg-[#fbfcfc] p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={uploadType}
            onChange={(e) => setUploadType(e.target.value as LoaiAnhBacSi)}
            disabled={actions.uploading}
            aria-label={vi ? "Phân loại ảnh" : "Photo category"}
            className="rounded-lg border border-line bg-white px-3 py-2 text-[13px] font-medium text-slate-800"
          >
            <option value="ANH_CONG_VIEC">{vi ? "Ảnh công tác" : "Work Activity"}</option>
            <option value="CHUNG_CHI">{vi ? "Chứng chỉ y khoa" : "Medical Certificate"}</option>
            <option value="GIAI_THUONG">{vi ? "Giải thưởng & Danh hiệu" : "Award & Honor"}</option>
          </select>
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            aria-label={vi ? "Chú thích ảnh" : "Photo caption"}
            placeholder={
              vi
                ? "Nhập chú thích ảnh (ví dụ: Bàn làm việc, Buổi hội chẩn...)"
                : "Photo caption (e.g., Examination room, Consultation...)"
            }
            className="min-w-[220px] flex-1 px-3 py-2 text-[13px]"
          />
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            className="hidden"
            onChange={(event) => void handleFile(event)}
            disabled={actions.uploading}
          />
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => fileInputRef.current?.click()}
            disabled={actions.uploading}
          >
            <UploadCloud size={15} aria-hidden="true" />
            {actions.uploading
              ? vi
                ? "Đang tải lên..."
                : "Uploading..."
              : vi
                ? "Chọn và tải ảnh"
                : "Choose & Upload"}
          </button>
        </div>
      </div>

      {photos.length > 0 ? (
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] sm:gap-3.5">
          {photos.map((photo) => (
            <div key={photo.id} className="flex flex-col overflow-hidden rounded-lg border border-line bg-white">
              <div className="relative h-[110px] w-full bg-[#edf0ef] sm:h-[130px]">
                <img
                  src={photo.url}
                  alt={photo.chuThich || "Doctor photo"}
                  className="h-full w-full object-cover"
                />
                <span
                  className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                  style={{ background: getLoaiAnhColor(photo.loai).hex }}
                >
                  <CheckCircle2 size={10} aria-hidden="true" />
                  {getLoaiAnhLabel(photo.loai, vi)}
                </span>
              </div>
              <div className="flex flex-1 items-center justify-between gap-1.5 px-2.5 py-2">
                <span className="truncate text-xs text-[#33443d]">
                  {photo.chuThich || (vi ? "Ảnh hoạt động" : "Work photo")}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingPhoto(photo)}
                    title={vi ? "Sửa chú thích" : "Edit caption"}
                    aria-label={vi ? "Sửa chú thích" : "Edit caption"}
                    className="cursor-pointer border-0 bg-transparent p-1.5 text-sky-700 sm:p-0.5"
                  >
                    <Pencil size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingId(photo.id)}
                    title={vi ? "Xóa ảnh" : "Delete photo"}
                    aria-label={vi ? "Xóa ảnh" : "Delete photo"}
                    className="cursor-pointer border-0 bg-transparent p-1.5 text-[#9e2e25] sm:p-0.5"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-6 text-center text-[13px] text-ink-soft">
          <ImageIcon size={32} className="mx-auto mb-2 block text-[#ccd3d0]" aria-hidden="true" />
          {vi ? "Chưa có hình ảnh hoạt động nào được tải lên." : "No work or clinic photos uploaded yet."}
        </div>
      )}

      {editingPhoto && (
        <EditDoctorPhotoModal
          photo={editingPhoto}
          vi={vi}
          saving={actions.savingDetails}
          onClose={() => setEditingPhoto(null)}
          onSave={(body) =>
            void actions.savePhotoDetails(editingPhoto.id, body).then((saved) => {
              if (saved) setEditingPhoto(null);
            })
          }
        />
      )}
      <ConfirmDialog
        isOpen={deletingId !== null}
        title={vi ? "Xác nhận xóa ảnh" : "Confirm Delete Photo"}
        message={
          vi
            ? "Bạn có chắc chắn muốn xóa ảnh hoạt động này khỏi hồ sơ làm việc? Thao tác này không thể hoàn tác."
            : "Are you sure you want to delete this photo from your professional profile? This action cannot be undone."
        }
        confirmLabel={vi ? "Xóa ảnh" : "Delete Photo"}
        cancelLabel={vi ? "Hủy" : "Cancel"}
        variant="danger"
        isLoading={actions.deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeletingId(null)}
      />
    </section>
  );
}
