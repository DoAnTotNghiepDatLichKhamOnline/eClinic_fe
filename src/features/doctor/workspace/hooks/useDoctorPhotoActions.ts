import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { doctorService } from "@/services/catalog/doctorService";
import type { ChuThichAnhBacSiToiRequest } from "@/types/catalog.type";
import type { LoaiAnhBacSi } from "@/types/common.type";
import type { Lang } from "@/types/i18n";
import { getApiErrorMessage } from "@/utils/apiError";
import { notifyAuth } from "@/utils/authNotification";
import { DOCTOR_SELF_PROFILE_KEY } from "./useDoctorSelfProfile";

/** Upload, caption edit and delete of the doctor's own profile photos, with their toasts. */
export function useDoctorPhotoActions(lang: Lang) {
  const client = useQueryClient();
  const vi = lang === "vi";
  const [uploading, setUploading] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const refreshProfile = () => client.invalidateQueries({ queryKey: DOCTOR_SELF_PROFILE_KEY });

  /** Resolves to true when the photo was uploaded, so the caller can clear its inputs. */
  const uploadPhoto = async (file: File, caption: string, type: LoaiAnhBacSi) => {
    if (!file.type.startsWith("image/")) {
      notifyAuth("error", vi ? "Vui lòng chọn file hình ảnh hợp lệ" : "Please select a valid image file", "");
      return false;
    }
    setUploading(true);
    try {
      const res = await doctorService.themAnhCongViecToi(file, caption.trim() || undefined, undefined, type);
      if (!res.thanhCong) {
        notifyAuth("error", res.thongDiep || "Upload failed", "");
        return false;
      }
      notifyAuth("success", vi ? "Tải ảnh thành công" : "Image uploaded successfully", "");
      void refreshProfile();
      return true;
    } catch (err) {
      notifyAuth("error", getApiErrorMessage(err, vi ? "Lỗi tải ảnh" : "Failed to upload image"), "");
      return false;
    } finally {
      setUploading(false);
    }
  };

  /** Resolves to true when the caption and type were saved, so the caller can close its dialog. */
  const savePhotoDetails = async (idAnh: number, body: ChuThichAnhBacSiToiRequest) => {
    setSavingDetails(true);
    try {
      const res = await doctorService.suaChuThichAnhToi(idAnh, body);
      if (!res.thanhCong) {
        notifyAuth("error", res.thongDiep || "Failed to update caption", "");
        return false;
      }
      notifyAuth(
        "success",
        vi ? "Cập nhật thông tin ảnh thành công" : "Photo details updated successfully",
        "",
      );
      void refreshProfile();
      return true;
    } catch (err) {
      notifyAuth(
        "error",
        getApiErrorMessage(err, vi ? "Lỗi cập nhật chú thích" : "Failed to update caption"),
        "",
      );
      return false;
    } finally {
      setSavingDetails(false);
    }
  };

  const deletePhoto = async (idAnh: number) => {
    setDeleting(true);
    try {
      const res = await doctorService.xoaAnhToi(idAnh);
      if (res.thanhCong) {
        notifyAuth("success", vi ? "Đã xóa ảnh" : "Photo deleted successfully", "");
        void refreshProfile();
      }
    } catch (err) {
      notifyAuth("error", getApiErrorMessage(err, vi ? "Lỗi xóa ảnh" : "Failed to delete photo"), "");
    } finally {
      setDeleting(false);
    }
  };

  return { uploading, savingDetails, deleting, uploadPhoto, savePhotoDetails, deletePhoto };
}
