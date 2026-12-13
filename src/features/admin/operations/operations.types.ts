import type { AdminSection } from "../AdminSidebar";

export type OperationsSection = Extract<
  AdminSection,
  "schedule" | "catalog" | "patients"
>;

export type CatalogTab = "specialties" | "clinics" | "medicines";

export type PatientsPageTab = "patients" | "appointments";

export interface PendingVerificationItem {
  id?: number;
  hoSo?: {
    id: number;
    hoTen: string | null;
  };
  taiKhoan?: {
    hoTen: string;
    /** null: phone-only account */
    email: string | null;
    soDienThoai?: string | null;
    /** Date of birth declared at registration (unverified) */
    ngaySinh?: string | null;
  };
  khopHoTen?: boolean;
  /** The account phone is one of the record's phones */
  khopSoDienThoai?: boolean;
  khopNgaySinh?: boolean;
}

