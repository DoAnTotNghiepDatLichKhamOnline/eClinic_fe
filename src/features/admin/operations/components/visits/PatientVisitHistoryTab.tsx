import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight, RotateCcw } from "lucide-react";
import { adminBookingService } from "@/services/booking";
import { doctorService, specialtyService } from "@/services/catalog";
import { useLanguage } from "@/shared/context/LanguageContext";
import { Pagination } from "@/shared/components/ui/Pagination";
import { DateField } from "@/shared/components/ui/DateField";
import { formatFullDate } from "@/utils/dateFormatting";
import { usePatientVisitFilters } from "../../hooks/usePatientVisitFilters";
import { visitDetailPath, type VisitNavState } from "../../visitRoutes";
import { timeOf } from "../../appointmentLabels";
import { EditedPill } from "./EditedPill";
import { VisitRowPrintButton } from "./VisitRowPrintButton";
import styles from "../../../AdminDashboardPage.module.css";

const controlClass =
  "rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none";
const labelClass = "flex flex-col gap-1 text-xs font-medium text-slate-700";

/** A patient's completed visits, newest first, each opening the full visit page. */
export function PatientVisitHistoryTab({ patientId }: { patientId: number }) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const location = useLocation();
  const filters = usePatientVisitFilters();
  const { params, doctorId, specialtyId, from, to, rangeError, hasActiveFilters } =
    filters;

  // Same keys as the Appointments tab, so the catalog lists come from cache.
  const doctorsQuery = useQuery({
    queryKey: ["catalog", "admin-doctors"],
    queryFn: () =>
      doctorService.getDanhSachBacSiQuanTri({ trang: 0, kichThuoc: 100 }),
  });
  const specialtiesQuery = useQuery({
    queryKey: ["catalog", "all-specialties-dropdown"],
    queryFn: () =>
      specialtyService.getDanhSachChuyenKhoaQuanTri({ trang: 0, kichThuoc: 100 }),
  });

  const listQuery = useQuery({
    queryKey: ["booking", "admin-patient-visits", "list", patientId, params],
    queryFn: () =>
      adminBookingService.getLanKhamCuaHoSoQuanTri(patientId, params ?? {}),
    enabled: !!params,
    placeholderData: keepPreviousData,
  });

  const doctors = doctorsQuery.data?.duLieu?.noiDung ?? [];
  const specialties = specialtiesQuery.data?.duLieu?.noiDung ?? [];
  const visibleDoctors = specialtyId
    ? doctors.filter((doctor) => doctor.idChuyenKhoa === specialtyId)
    : doctors;

  const handleSpecialtyChange = (value: string) => {
    const nextId = value ? Number(value) : undefined;
    const selectedDoctor = doctors.find((doctor) => doctor.id === doctorId);
    const keepsDoctor =
      !nextId || !selectedDoctor || selectedDoctor.idChuyenKhoa === nextId;
    filters.setFilters(
      keepsDoctor
        ? { vspecialty: value || undefined }
        : { vspecialty: value, vdoctor: undefined },
    );
  };

  const navState: VisitNavState = { from: location.pathname + location.search };
  const page = listQuery.data?.duLieu;
  const items = page?.noiDung ?? [];

  const renderList = () => {
    if (!params) return null;
    if (listQuery.isLoading) {
      return Array.from({ length: 3 }, (_, index) => (
        <li key={index} className="space-y-2 px-3 py-3">
          <div className="h-3.5 w-40 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-64 max-w-full animate-pulse rounded bg-slate-100" />
        </li>
      ));
    }
    if (listQuery.isError) {
      return (
        <li
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>
            {vi ? "Không tải được lịch sử khám." : "Could not load the exam history."}
          </span>
          <button
            type="button"
            className={styles.actionBtnDanger}
            onClick={() => void listQuery.refetch()}
          >
            <RotateCcw size={13} aria-hidden="true" />
            {vi ? "Thử lại" : "Retry"}
          </button>
        </li>
      );
    }
    if (items.length === 0) {
      return (
        <li className="py-8 text-center text-sm text-slate-500">
          {hasActiveFilters ? (
            <>
              <p>
                {vi
                  ? "Không có lượt khám nào khớp bộ lọc."
                  : "No visits match these filters."}
              </p>
              <button
                type="button"
                onClick={filters.resetFilters}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
              >
                <RotateCcw size={13} aria-hidden="true" />
                {vi ? "Đặt lại bộ lọc" : "Reset filters"}
              </button>
            </>
          ) : (
            <p>
              {vi
                ? "Bệnh nhân chưa có lượt khám nào hoàn thành."
                : "No completed visits yet."}
            </p>
          )}
        </li>
      );
    }
    return items.map((item) => {
      const ketQua = item.ketQua;
      const rxCount = ketQua?.donThuoc?.length ?? 0;
      const doctor = [item.bacSi.hocVi, item.bacSi.hoTen].filter(Boolean).join(" ");
      return (
        <li key={item.idLichHen} className="flex items-center gap-2">
          <Link
            to={visitDetailPath(patientId, item.idLichHen)}
            state={navState}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-3 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-600"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="font-semibold text-slate-900">
                  {formatFullDate(item.gioKhamDuKien, lang)}
                </span>
                <span className="tabular-nums text-slate-600">
                  {timeOf(item.gioKhamDuKien)}
                </span>
                {ketQua?.ngaySuaCuoi && <EditedPill />}
              </p>
              <p className="text-xs text-slate-600">
                {doctor} · {item.tenChuyenKhoa}
              </p>
              {ketQua ? (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-700">
                  <span className="break-words font-medium">{ketQua.chanDoan}</span>
                  {ketQua.icdChinh && (
                    <span className="rounded border border-slate-300 bg-slate-50 px-1.5 font-mono text-[11px] font-semibold text-slate-800">
                      {ketQua.icdChinh.ma}
                    </span>
                  )}
                  <span className="text-slate-500">
                    ·{" "}
                    {rxCount > 0
                      ? `${rxCount} ${vi ? "thuốc" : rxCount === 1 ? "drug" : "drugs"}`
                      : vi
                        ? "Không kê đơn"
                        : "No prescription"}
                  </span>
                </p>
              ) : (
                <p className="text-xs font-semibold text-amber-800">
                  {vi ? "Chưa có hồ sơ khám" : "No visit record yet"}
                </p>
              )}
            </div>
            <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-slate-400" />
          </Link>
          <VisitRowPrintButton
            patientId={patientId}
            visitId={item.idLichHen}
            disabled={!ketQua}
            dateLabel={formatFullDate(item.gioKhamDuKien, lang)}
          />
        </li>
      );
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <label className={labelClass}>
            <span>{vi ? "Chuyên khoa" : "Specialty"}</span>
            <select
              value={specialtyId ?? ""}
              onChange={(e) => handleSpecialtyChange(e.target.value)}
              className={controlClass}
            >
              <option value="">{vi ? "Tất cả chuyên khoa" : "All specialties"}</option>
              {specialties.map((specialty) => (
                <option key={specialty.id} value={specialty.id}>
                  {vi
                    ? specialty.tenChuyenKhoa
                    : (specialty.tenChuyenKhoaEn ?? specialty.tenChuyenKhoa)}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            <span>{vi ? "Bác sĩ" : "Doctor"}</span>
            <select
              value={doctorId ?? ""}
              onChange={(e) => filters.setFilters({ vdoctor: e.target.value || undefined })}
              className={controlClass}
            >
              <option value="">{vi ? "Tất cả bác sĩ" : "All doctors"}</option>
              {visibleDoctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.hoTen}
                  {specialtyId ? "" : ` (${doctor.tenChuyenKhoa})`}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            <span>{vi ? "Từ ngày" : "From"}</span>
            <DateField
              size="small"
              value={from ?? ""}
              onChange={(value) => filters.setFilters({ vfrom: value || undefined })}
              className="w-36"
            />
          </label>
          <label className={labelClass}>
            <span>{vi ? "Đến ngày" : "To"}</span>
            <DateField
              size="small"
              value={to ?? ""}
              onChange={(value) => filters.setFilters({ vto: value || undefined })}
              className="w-36"
            />
          </label>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {rangeError ? (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {rangeError}
            </p>
          ) : (
            <span />
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={filters.resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
            >
              <RotateCcw size={13} aria-hidden="true" />
              {vi ? "Đặt lại bộ lọc" : "Reset filters"}
            </button>
          )}
        </div>
      </div>

      <ul
        aria-label={vi ? "Các lượt đã khám, mới nhất trước" : "Completed visits, newest first"}
        className="divide-y divide-slate-100"
        aria-busy={listQuery.isFetching}
      >
        {renderList()}
      </ul>

      {params && page && page.tongSoTrang > 1 && (
        <Pagination
          currentPage={page.trang}
          totalPages={page.tongSoTrang}
          totalElements={page.tongSoPhanTu}
          pageSize={page.kichThuoc}
          onPageChange={filters.setPage}
        />
      )}
    </div>
  );
}
