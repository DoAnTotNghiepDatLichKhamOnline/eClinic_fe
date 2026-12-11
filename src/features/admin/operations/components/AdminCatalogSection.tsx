import { useState, useEffect, useMemo } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import {
  specialtyService,
  clinicService,
  medicineService,
} from "@/services/catalog";
import { useLanguage } from "@/shared/context/LanguageContext";
import { getApiErrorMessage } from "@/utils/apiError";
import type {
  ThuocResponse,
  PhongKhamQuanTriResponse,
  ChuyenKhoaResponse,
} from "@/types/catalog.type";
import type { CatalogTab } from "../operations.types";
import styles from "../../AdminDashboardPage.module.css";
import { CATALOG_QUERY_KEYS } from "./catalog/catalog.constants";
import { SpecialtiesTab } from "./catalog/SpecialtiesTab";
import { ClinicsTab } from "./catalog/ClinicsTab";
import { MedicinesTab } from "./catalog/MedicinesTab";
import { AddSpecialtyModal } from "./catalog/modals/AddSpecialtyModal";
import { EditSpecialtyModal } from "./catalog/modals/EditSpecialtyModal";
import { AddClinicModal } from "./catalog/modals/AddClinicModal";
import { EditClinicModal } from "./catalog/modals/EditClinicModal";
import { AddMedicineModal } from "./catalog/modals/AddMedicineModal";
import { EditMedicineModal } from "./catalog/modals/EditMedicineModal";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { notifyAuth } from "@/utils/authNotification";
import { adminSpecialtiesPageQueryOptions } from "../../adminSectionQueries";

/** Dims a tab while it shows the previous rows of a search or page still loading. */
const dimWhile = (isPlaceholder: boolean) =>
  `transition-opacity ${isPlaceholder ? "opacity-60" : ""}`;

export function AdminCatalogSection() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const client = useQueryClient();
  const [tab, setTab] = useState<CatalogTab>("specialties");
  const [specialtiesPage, setSpecialtiesPage] = useState(0);
  const [clinicsPage, setClinicsPage] = useState(0);
  const [medicinesPage, setMedicinesPage] = useState(0);
  const [specialtySearch, setSpecialtySearch] = useState("");
  const [debouncedSpecialtySearch, setDebouncedSpecialtySearch] = useState("");
  const [medicineSearch, setMedicineSearch] = useState("");
  const [debouncedMedicineSearch, setDebouncedMedicineSearch] = useState("");
  const [medicineBhytFilter, setMedicineBhytFilter] = useState<
    "ALL" | "CO_BHYT" | "KHONG_BHYT"
  >("ALL");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Debounce search 350ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSpecialtySearch(specialtySearch.trim());
      setSpecialtiesPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [specialtySearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedMedicineSearch(medicineSearch.trim());
      setMedicinesPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [medicineSearch]);

  // Edit states for modals
  const [editingSpecialty, setEditingSpecialty] =
    useState<ChuyenKhoaResponse | null>(null);
  const [editingClinic, setEditingClinic] =
    useState<PhongKhamQuanTriResponse | null>(null);
  const [editingMedicine, setEditingMedicine] = useState<ThuocResponse | null>(
    null,
  );

  // Add modal states
  const [isAddSpecialtyOpen, setIsAddSpecialtyOpen] = useState(false);
  const [isAddClinicOpen, setIsAddClinicOpen] = useState(false);
  const [isAddMedicineOpen, setIsAddMedicineOpen] = useState(false);

  // Confirm dialog states
  const [deletingSpecialty, setDeletingSpecialty] = useState<ChuyenKhoaResponse | null>(null);
  const [isDeletingSpecialty, setIsDeletingSpecialty] = useState(false);
  const [deactivatingClinicId, setDeactivatingClinicId] = useState<number | null>(null);
  const [isDeactivatingClinic, setIsDeactivatingClinic] = useState(false);
  const [disablingMedicineId, setDisablingMedicineId] = useState<number | null>(null);
  const [isDisablingMedicine, setIsDisablingMedicine] = useState(false);

  // Search and paging keep the old rows (dimmed) instead of blanking the table
  const specialtiesQuery = useQuery({
    ...adminSpecialtiesPageQueryOptions(debouncedSpecialtySearch, specialtiesPage),
    placeholderData: keepPreviousData,
  });

  const clinicsQuery = useQuery({
    queryKey: [...CATALOG_QUERY_KEYS.adminClinics, tab, clinicsPage],
    queryFn: () =>
      clinicService.getDanhSachPhongKhamQuanTri({ trang: clinicsPage, kichThuoc: 10 }),
    enabled: tab === "clinics",
    placeholderData: keepPreviousData,
  });

  const medicinesQuery = useQuery({
    queryKey: [
      ...CATALOG_QUERY_KEYS.adminMedicines,
      debouncedMedicineSearch,
      medicinesPage,
    ],
    queryFn: () =>
      medicineService.getDanhSachThuocQuanTri({
        tuKhoa: debouncedMedicineSearch || undefined,
        trang: medicinesPage,
        kichThuoc: 10,
      }),
    enabled: tab === "medicines",
    placeholderData: keepPreviousData,
  });

  const allSpecialtiesQuery = useQuery({
    queryKey: ["catalog", "all-specialties-dropdown"],
    queryFn: () =>
      specialtyService.getDanhSachChuyenKhoaQuanTri({ trang: 0, kichThuoc: 100 }),
    enabled: isAddClinicOpen || Boolean(editingClinic),
  });

  const showFailure = (cause: unknown) => {
    const errorMsg = getApiErrorMessage(
      cause,
      vi ? "Thao tác thất bại." : "The operation failed.",
    );
    setError(errorMsg);
    setMessage("");
    notifyAuth("error", vi ? "Thao tác thất bại" : "Operation failed", errorMsg);
  };

  const finish = async (text: string, keys: readonly (readonly string[])[]) => {
    setError("");
    setMessage(text);
    notifyAuth("success", vi ? "Thành công" : "Success", text);
    await Promise.all(
      keys.map((queryKey) => client.invalidateQueries({ queryKey })),
    );
  };

  const handleConfirmDeleteSpecialty = async () => {
    if (!deletingSpecialty) return;
    try {
      setIsDeletingSpecialty(true);
      await specialtyService.xoaChuyenKhoa(deletingSpecialty.id);
      await finish(
        vi ? "Đã xóa chuyên khoa thành công" : "Specialty deleted successfully",
        [CATALOG_QUERY_KEYS.adminSpecialties, CATALOG_QUERY_KEYS.publicSpecialties],
      );
      setDeletingSpecialty(null);
    } catch (cause) {
      showFailure(cause);
    } finally {
      setIsDeletingSpecialty(false);
    }
  };

  const handleConfirmDeactivateClinic = async () => {
    if (deactivatingClinicId === null) return;
    try {
      setIsDeactivatingClinic(true);
      await clinicService.ngungHoatDongPhongKham(deactivatingClinicId);
      await finish(
        vi ? "Đã ngừng hoạt động phòng khám" : "Clinic deactivated",
        [CATALOG_QUERY_KEYS.adminClinics, CATALOG_QUERY_KEYS.publicClinics],
      );
      setDeactivatingClinicId(null);
    } catch (cause) {
      showFailure(cause);
    } finally {
      setIsDeactivatingClinic(false);
    }
  };

  const handleConfirmDisableMedicine = async () => {
    if (disablingMedicineId === null) return;
    try {
      setIsDisablingMedicine(true);
      await medicineService.ngungDungThuoc(disablingMedicineId);
      await finish(
        vi ? "Đã ngừng dùng thuốc" : "Medicine disabled",
        [CATALOG_QUERY_KEYS.adminMedicines],
      );
      setDisablingMedicineId(null);
    } catch (cause) {
      showFailure(cause);
    } finally {
      setIsDisablingMedicine(false);
    }
  };

  const specialtiesList = specialtiesQuery.data?.duLieu?.noiDung ?? [];
  const clinicsList = clinicsQuery.data?.duLieu?.noiDung ?? [];
  const rawMedicinesList = medicinesQuery.data?.duLieu?.noiDung ?? [];
  const medicinesList = useMemo(() => {
    if (medicineBhytFilter === "CO_BHYT") {
      return rawMedicinesList.filter((m) => m.coBaoHiem === true);
    }
    if (medicineBhytFilter === "KHONG_BHYT") {
      return rawMedicinesList.filter((m) => !m.coBaoHiem);
    }
    return rawMedicinesList;
  }, [rawMedicinesList, medicineBhytFilter]);

  return (
    <section className={styles.sectionCard}>
      {error && (
        <p role="alert" className="mb-3 text-sm text-rose-700 font-semibold">
          {error}
        </p>
      )}
      {message && (
        <p
          role="status"
          className="mb-3 text-sm text-emerald-800 font-semibold"
        >
          {message}
        </p>
      )}

      {/* Tabs with inline Action Buttons */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <div className="flex min-w-0 max-w-full gap-2 overflow-x-auto">
          {(["specialties", "clinics", "medicines"] as const).map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={tab === value}
              className={`shrink-0 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-semibold transition-colors ${
                tab === value
                  ? "border-emerald-800 text-emerald-900 bg-emerald-50/50"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
              onClick={() => setTab(value)}
            >
              {value === "specialties"
                ? vi
                  ? "Chuyên khoa"
                  : "Specialties"
                : value === "clinics"
                  ? vi
                    ? "Phòng khám"
                    : "Clinics"
                  : vi
                    ? "Danh mục thuốc"
                    : "Medicines"}
            </button>
          ))}
        </div>

        <div className="pb-2">
          {tab === "specialties" && (
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder={
                    vi ? "Tìm chuyên khoa..." : "Search specialty..."
                  }
                  value={specialtySearch}
                  onChange={(e) => setSpecialtySearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white w-48 sm:w-56"
                />
              </div>
              <button
                type="button"
                onClick={() => setIsAddSpecialtyOpen(true)}
                className={styles.actionBtnPrimary}
              >
                <Plus size={14} />
                <span>{vi ? "Thêm chuyên khoa" : "Add Specialty"}</span>
              </button>
            </div>
          )}
          {tab === "clinics" && (
            <button
              type="button"
              onClick={() => setIsAddClinicOpen(true)}
              className={styles.actionBtnPrimary}
            >
              <Plus size={14} />
              <span>{vi ? "Thêm phòng khám" : "Add Clinic"}</span>
            </button>
          )}
          {tab === "medicines" && (
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder={
                    vi
                      ? "Tìm thuốc, hoạt chất..."
                      : "Search medicine, active ingredient..."
                  }
                  value={medicineSearch}
                  onChange={(e) => setMedicineSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white w-48 sm:w-56"
                />
              </div>
              <select
                value={medicineBhytFilter}
                onChange={(e) =>
                  setMedicineBhytFilter(
                    e.target.value as "ALL" | "CO_BHYT" | "KHONG_BHYT",
                  )
                }
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="ALL">
                  {vi ? "Tất cả BHYT" : "All Insurance"}
                </option>
                <option value="CO_BHYT">{vi ? "Có BHYT" : "Has BHYT"}</option>
                <option value="KHONG_BHYT">
                  {vi ? "Không có BHYT" : "No BHYT"}
                </option>
              </select>
              <button
                type="button"
                onClick={() => setIsAddMedicineOpen(true)}
                className={styles.actionBtnPrimary}
              >
                <Plus size={14} />
                <span>{vi ? "Thêm thuốc" : "Add Medicine"}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: SPECIALTIES */}
      {tab === "specialties" && (
        <div className={dimWhile(specialtiesQuery.isPlaceholderData)}>
          <SpecialtiesTab
            specialties={specialtiesList}
            isLoading={specialtiesQuery.isLoading}
            currentPage={specialtiesPage}
            totalPages={specialtiesQuery.data?.duLieu?.tongSoTrang ?? 1}
            totalElements={specialtiesQuery.data?.duLieu?.tongSoPhanTu}
            onPageChange={setSpecialtiesPage}
            onOpenAddModal={() => setIsAddSpecialtyOpen(true)}
            onSelectEdit={(item) => setEditingSpecialty(item)}
            onDeleteSpecialty={(item) => setDeletingSpecialty(item)}
          />
        </div>
      )}

      {/* TAB 2: CLINICS */}
      {tab === "clinics" && (
        <div className={dimWhile(clinicsQuery.isPlaceholderData)}>
          <ClinicsTab
            clinics={clinicsList}
            isLoading={clinicsQuery.isLoading}
            currentPage={clinicsPage}
            totalPages={clinicsQuery.data?.duLieu?.tongSoTrang ?? 1}
            totalElements={clinicsQuery.data?.duLieu?.tongSoPhanTu}
            onPageChange={setClinicsPage}
            onOpenAddModal={() => setIsAddClinicOpen(true)}
            onSelectEdit={(clinic) => setEditingClinic(clinic)}
            onDeactivate={(id) => setDeactivatingClinicId(id)}
            onActivate={(id) => {
              void clinicService
                .hoatDongLaiPhongKham(id)
                .then(() =>
                  finish(
                    vi ? "Đã kích hoạt lại phòng khám" : "Clinic activated",
                    [
                      CATALOG_QUERY_KEYS.adminClinics,
                      CATALOG_QUERY_KEYS.publicClinics,
                    ],
                  ),
                )
                .catch(showFailure);
            }}
          />
        </div>
      )}

      {/* TAB 3: MEDICINES */}
      {tab === "medicines" && (
        <div className={dimWhile(medicinesQuery.isPlaceholderData)}>
          <MedicinesTab
            medicines={medicinesList}
            isLoading={medicinesQuery.isLoading}
            currentPage={medicinesPage}
            totalPages={medicinesQuery.data?.duLieu?.tongSoTrang ?? 1}
            totalElements={medicinesQuery.data?.duLieu?.tongSoPhanTu}
            onPageChange={setMedicinesPage}
            onOpenAddModal={() => setIsAddMedicineOpen(true)}
            onSelectEdit={(medicine) => setEditingMedicine(medicine)}
            onVerify={(id) => {
              void medicineService
                .xacMinhThuoc(id)
                .then(() =>
                  finish(
                    vi
                      ? "Đã xác minh thuốc vào danh mục chính thức"
                      : "Medicine verified",
                    [CATALOG_QUERY_KEYS.adminMedicines],
                  ),
                )
                .catch(showFailure);
            }}
            onDisable={(id) => setDisablingMedicineId(id)}
            onReactivate={(id) => {
              void medicineService
                .dungLaiThuoc(id)
                .then(() =>
                  finish(
                    vi ? "Đã kích hoạt dùng lại thuốc" : "Medicine reactivated",
                    [CATALOG_QUERY_KEYS.adminMedicines],
                  ),
                )
                .catch(showFailure);
            }}
          />
        </div>
      )}

      {/* SPECIALTY MODALS */}
      <AddSpecialtyModal
        isOpen={isAddSpecialtyOpen}
        onClose={() => setIsAddSpecialtyOpen(false)}
        onSuccess={async (text) => {
          await finish(text, [
            CATALOG_QUERY_KEYS.adminSpecialties,
            CATALOG_QUERY_KEYS.publicSpecialties,
          ]);
        }}
        onError={(err) => {
          setError(err);
          setMessage("");
        }}
      />
      <EditSpecialtyModal
        specialty={editingSpecialty}
        onClose={() => setEditingSpecialty(null)}
        onSuccess={async (text) => {
          await finish(text, [
            CATALOG_QUERY_KEYS.adminSpecialties,
            CATALOG_QUERY_KEYS.publicSpecialties,
          ]);
        }}
        onError={(err) => {
          setError(err);
          setMessage("");
        }}
      />

      {/* CLINIC MODALS */}
      <AddClinicModal
        isOpen={isAddClinicOpen}
        specialties={allSpecialtiesQuery.data?.duLieu?.noiDung ?? specialtiesList}
        onClose={() => setIsAddClinicOpen(false)}
        onSuccess={async (text) => {
          await finish(text, [
            CATALOG_QUERY_KEYS.adminClinics,
            CATALOG_QUERY_KEYS.publicClinics,
          ]);
        }}
        onError={(err) => {
          setError(err);
          setMessage("");
        }}
      />
      <EditClinicModal
        clinic={editingClinic}
        specialties={specialtiesList}
        onClose={() => setEditingClinic(null)}
        onSuccess={async (text) => {
          await finish(text, [
            CATALOG_QUERY_KEYS.adminClinics,
            CATALOG_QUERY_KEYS.publicClinics,
          ]);
        }}
        onError={(err) => {
          setError(err);
          setMessage("");
        }}
      />

      {/* MEDICINE MODALS */}
      <AddMedicineModal
        isOpen={isAddMedicineOpen}
        onClose={() => setIsAddMedicineOpen(false)}
        onSuccess={async (text) => {
          await finish(text, [CATALOG_QUERY_KEYS.adminMedicines]);
        }}
        onError={(err) => {
          setError(err);
          setMessage("");
        }}
      />
      <EditMedicineModal
        medicine={editingMedicine}
        onClose={() => setEditingMedicine(null)}
        onSuccess={async (text) => {
          await finish(text, [CATALOG_QUERY_KEYS.adminMedicines]);
        }}
        onError={(err) => {
          setError(err);
          setMessage("");
        }}
      />

      {/* Confirm dialog xóa chuyên khoa */}
      <ConfirmDialog
        isOpen={deletingSpecialty !== null}
        title={vi ? "Xóa chuyên khoa" : "Delete Specialty"}
        message={
          deletingSpecialty
            ? vi
              ? `Bạn có chắc chắn muốn xóa chuyên khoa "${deletingSpecialty.tenChuyenKhoa}"? Thao tác này không thể hoàn tác.`
              : `Are you sure you want to delete specialty "${deletingSpecialty.tenChuyenKhoa}"? This action cannot be undone.`
            : ""
        }
        confirmLabel={vi ? "Xóa chuyên khoa" : "Delete Specialty"}
        cancelLabel={vi ? "Hủy" : "Cancel"}
        variant="danger"
        isLoading={isDeletingSpecialty}
        onConfirm={handleConfirmDeleteSpecialty}
        onCancel={() => setDeletingSpecialty(null)}
      />

      {/* Confirm dialog ngừng hoạt động phòng khám */}
      <ConfirmDialog
        isOpen={deactivatingClinicId !== null}
        title={vi ? "Ngừng hoạt động phòng khám" : "Deactivate Clinic"}
        message={
          vi
            ? "Bạn có chắc chắn muốn chuyển phòng khám này sang trạng thái ngừng hoạt động?"
            : "Are you sure you want to deactivate this clinic?"
        }
        confirmLabel={vi ? "Ngừng hoạt động" : "Deactivate"}
        cancelLabel={vi ? "Hủy" : "Cancel"}
        variant="danger"
        isLoading={isDeactivatingClinic}
        onConfirm={handleConfirmDeactivateClinic}
        onCancel={() => setDeactivatingClinicId(null)}
      />

      {/* Confirm dialog ngừng dùng thuốc */}
      <ConfirmDialog
        isOpen={disablingMedicineId !== null}
        title={vi ? "Ngừng sử dụng thuốc" : "Disable Medicine"}
        message={
          vi
            ? "Bạn có chắc chắn muốn ngừng sử dụng thuốc này trong danh mục kê đơn?"
            : "Are you sure you want to disable this medicine from the catalog?"
        }
        confirmLabel={vi ? "Ngừng sử dụng" : "Disable"}
        cancelLabel={vi ? "Hủy" : "Cancel"}
        variant="danger"
        isLoading={isDisablingMedicine}
        onConfirm={handleConfirmDisableMedicine}
        onCancel={() => setDisablingMedicineId(null)}
      />
    </section>
  );
}
