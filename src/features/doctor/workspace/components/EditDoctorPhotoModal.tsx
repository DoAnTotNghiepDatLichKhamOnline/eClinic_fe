import { useState } from "react";
import { Loader2, Pencil, X } from "lucide-react";
import type { AnhBacSiResponse, ChuThichAnhBacSiToiRequest } from "@/types/catalog.type";
import type { LoaiAnhBacSi } from "@/types/common.type";

interface EditDoctorPhotoModalProps {
  photo: AnhBacSiResponse;
  vi: boolean;
  saving: boolean;
  onSave: (body: ChuThichAnhBacSiToiRequest) => void;
  onClose: () => void;
}

const FIELD_CLASS =
  "w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none";

/** Edits the category and the VI/EN captions of one of the doctor's photos. */
export function EditDoctorPhotoModal({ photo, vi, saving, onSave, onClose }: EditDoctorPhotoModalProps) {
  const [type, setType] = useState<LoaiAnhBacSi>(photo.loai || "ANH_CONG_VIEC");
  const [caption, setCaption] = useState(photo.chuThich || "");
  const [captionEn, setCaptionEn] = useState(photo.chuThichEn || "");

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-0 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-sm sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" className="max-h-[100dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-h-[90vh] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Pencil size={16} className="text-blue-600" />
            {vi ? "Chỉnh sửa ảnh hồ sơ" : "Edit Profile Photo"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={vi ? "Đóng" : "Close"}
            className="text-slate-400 hover:text-slate-600"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="h-32 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <img src={photo.url} alt="" className="h-full w-full object-contain" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {vi ? "Phân loại ảnh" : "Photo Category"}
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as LoaiAnhBacSi)}
              disabled={saving}
              className={`${FIELD_CLASS} bg-white font-medium`}
            >
              <option value="ANH_CONG_VIEC">{vi ? "Ảnh hoạt động công tác" : "Work Activity"}</option>
              <option value="CHUNG_CHI">{vi ? "Chứng chỉ y khoa" : "Medical Certificate"}</option>
              <option value="GIAI_THUONG">{vi ? "Giải thưởng & Danh hiệu" : "Award & Honor"}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {vi ? "Chú thích (Tiếng Việt)" : "Caption (Vietnamese)"}
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={vi ? "Ví dụ: Phòng khám chuyên khoa..." : "E.g. Examination room..."}
              className={FIELD_CLASS}
              disabled={saving}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {vi ? "Chú thích (Tiếng Anh - Tùy chọn)" : "Caption (English - Optional)"}
            </label>
            <input
              type="text"
              value={captionEn}
              onChange={(e) => setCaptionEn(e.target.value)}
              placeholder="E.g. Clinical consultation room..."
              className={FIELD_CLASS}
              disabled={saving}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 border-t border-slate-100 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition sm:min-h-0"
            >
              {vi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={() =>
                onSave({
                  chuThich: caption.trim() || undefined,
                  chuThichEn: captionEn.trim() || undefined,
                  loai: type,
                })
              }
              disabled={saving}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition sm:min-h-0"
            >
              {saving && <Loader2 size={13} className="animate-spin" />}
              {vi ? "Lưu thay đổi" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
