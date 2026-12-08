import type {
  TrangThaiBacSi,
  TrangThaiLienKet,
  TrangThaiTaiKhoan,
  VaiTro,
} from "@/types/common.type";

interface BilingualLabel {
  vi: string;
  en: string;
}

/** Labels of the account enums shown in Quản lý tài khoản (table row and Chi tiết). */
export const ROLE_LABELS: Record<VaiTro, BilingualLabel> = {
  BENH_NHAN: { vi: "Bệnh nhân", en: "Patient" },
  BAC_SI: { vi: "Bác sĩ", en: "Doctor" },
  QUAN_TRI_VIEN: { vi: "Quản trị viên", en: "Admin" },
};

export const ACCOUNT_STATUS_LABELS: Record<TrangThaiTaiKhoan, BilingualLabel> = {
  DA_KICH_HOAT: { vi: "Đã kích hoạt", en: "Active" },
  CHO_XAC_NHAN: { vi: "Chờ xác nhận", en: "Pending" },
  VO_HIEU_HOA: { vi: "Đã khóa", en: "Locked" },
};

/** Link status between a patient account and its patient record. */
export const RECORD_LINK_LABELS: Record<TrangThaiLienKet, BilingualLabel> = {
  CHUA_LIEN_KET: { vi: "Chưa liên kết", en: "Not linked" },
  CHO_XAC_MINH: { vi: "Chờ xác minh", en: "Pending verification" },
  DA_LIEN_KET: { vi: "Đã liên kết", en: "Linked" },
};

/** Same wording as Quản lý bác sĩ (AdminDoctorPanel). */
export const DOCTOR_STATUS_LABELS: Record<TrangThaiBacSi, BilingualLabel> = {
  DANG_CONG_TAC: { vi: "Đang công tác", en: "Active" },
  NGUNG_CONG_TAC: { vi: "Ngừng công tác", en: "Inactive" },
};
