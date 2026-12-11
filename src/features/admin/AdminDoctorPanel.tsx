import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  UserPlus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  FileText,
  Lock,
  RotateCcw,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { useDanhSachChuyenKhoa } from "@/hooks/useCatalog";
import type { BacSiQuanTriResponse, HoSoBacSiQuanTriResponse } from "@/types/catalog.type";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { Pagination } from "@/shared/components/ui/Pagination";
import { AddDoctorModal } from "./doctors/components/AddDoctorModal";
import {
  DeactivateDoctorModal,
  type DeactivationTarget,
} from "./doctors/components/DeactivateDoctorModal";
import { DoctorProfileModal } from "./doctors/components/DoctorProfileModal";
import { DoctorReviewsTab } from "./doctors/components/DoctorReviewsTab";
import { toDirectoryRow } from "./doctors/doctorAccountFields";
import { useAdminDoctorList } from "./doctors/hooks/useAdminDoctorList";
import { useDoctorPanelFeedback } from "./doctors/hooks/useDoctorPanelFeedback";
import { useDoctorWorkStatus } from "./doctors/hooks/useDoctorWorkStatus";
import { reactivationSummary } from "./doctors/reactivationSummary";
import styles from "./AdminDashboardPage.module.css";

type DoctorTab = "directory" | "reviews";

export function AdminDoctorPanel() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  // The tab lives in the URL (`tab=reviews`), so Back from a review's visit page reopens Đánh giá.
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: DoctorTab = searchParams.get("tab") === "reviews" ? "reviews" : "directory";
  // Switching tabs drops the other tab's URL filters (the reviews tab's r* params).
  const setTab = (value: DoctorTab) =>
    setSearchParams(value === "reviews" ? { tab: "reviews" } : {});
  // `?q=` seeds the search, e.g. from the doctor box in Quản lý tài khoản's lock modal.
  const initialQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  const [selectedDoctor, setSelectedDoctor] =
    useState<BacSiQuanTriResponse | null>(null);
  const { error, message, fail, notifySuccess } = useDoctorPanelFeedback(vi);
  const workStatus = useDoctorWorkStatus();
  const [deactivatingDoctor, setDeactivatingDoctor] = useState<DeactivationTarget | null>(null);
  // `?add=1` opens the add form, e.g. from "Thêm bác sĩ" in Quản lý tài khoản.
  const [isAddDoctorOpen, setIsAddDoctorOpen] = useState(
    () => searchParams.get("add") === "1",
  );
  const closeAddDoctor = () => {
    setIsAddDoctorOpen(false);
    if (searchParams.has("add")) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("add");
          return next;
        },
        { replace: true },
      );
    }
  };
  const [reactivatingDoctor, setReactivatingDoctor] = useState<BacSiQuanTriResponse | null>(null);
  const [isReactivating, setIsReactivating] = useState(false);
  const [justAdded, setJustAdded] = useState<HoSoBacSiQuanTriResponse | null>(null);
  const [openAtPhotos, setOpenAtPhotos] = useState(false);

  const PAGE_SIZE = 20;
  type DoctorSortField = "id" | "maBacSi" | "hoTen" | "email";
  const [sortField, setSortField] = useState<DoctorSortField>("id");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  // Debounce search 400ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  const specialties = useDanhSachChuyenKhoa({ kichThuoc: 100 }).danhSach;
  const doctorsQuery = useAdminDoctorList(
    { tuKhoa: debouncedQuery, idChuyenKhoa: specialtyFilter, trangThai: statusFilter },
    tab === "directory",
  );
  const allDoctors = doctorsQuery.data ?? [];

  const handleSort = (field: DoctorSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const renderSortIndicator = (field: DoctorSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown size={13} className="text-slate-400 opacity-60 group-hover:opacity-100" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp size={13} className="text-teal-700" />
    ) : (
      <ArrowDown size={13} className="text-teal-700" />
    );
  };

  const sortedDoctors = useMemo(() => {
    const list = [...allDoctors];
    list.sort((a, b) => {
      const aVal = a[sortField] ?? "";
      const bVal = b[sortField] ?? "";
      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
      }
      const cmp = String(aVal).localeCompare(String(bVal), vi ? "vi" : "en", {
        sensitivity: "base",
        numeric: true,
      });
      return sortDirection === "asc" ? cmp : -cmp;
    });
    return list;
  }, [allDoctors, sortField, sortDirection, vi]);

  const totalElements = sortedDoctors.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));
  const pagedDoctors = useMemo(() => {
    const start = page * PAGE_SIZE;
    return sortedDoctors.slice(start, start + PAGE_SIZE);
  }, [sortedDoctors, page]);

  /** "Ngừng" on an active row, "Hoàn tất ngừng công tác" on a half-finished one: the same modal. */
  const openDeactivate = async (doctor: BacSiQuanTriResponse) => {
    try {
      setDeactivatingDoctor({ doctor, impact: await workStatus.loadImpact(doctor.id) });
    } catch (cause) {
      fail(cause);
    }
  };

  const handleConfirmReactivate = async () => {
    if (!reactivatingDoctor) return;
    try {
      setIsReactivating(true);
      const result = await workStatus.reactivate(reactivatingDoctor.id);
      notifySuccess(
        result.duLieu
          ? reactivationSummary(result.duLieu, vi)
          : result.thongDiep || (vi ? "Bác sĩ đã công tác trở lại" : "Doctor reactivated"),
      );
      setReactivatingDoctor(null);
    } catch (cause) {
      fail(cause, vi ? "Kích hoạt lại thất bại" : "Reactivation failed");
    } finally {
      setIsReactivating(false);
    }
  };

  return (
    <section className={styles.sectionCard}>
      {/* Tabs with inline Action Button */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <div className="flex min-w-0 max-w-full gap-2 overflow-x-auto">
          {(["directory", "reviews"] as const).map((value) => (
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
              {value === "directory"
                ? vi
                  ? "Bác sĩ"
                  : "Doctors"
                : vi
                  ? "Đánh giá"
                  : "Reviews"}
            </button>
          ))}
        </div>

        {tab === "directory" && (
          <div className="pb-2">
            <button
              type="button"
              onClick={() => setIsAddDoctorOpen(true)}
              className={styles.actionBtnPrimary}
            >
              <UserPlus size={14} />
              <span>{vi ? "Thêm bác sĩ" : "Add Doctor"}</span>
            </button>
          </div>
        )}
      </div>
      {error && (
        <p className="mb-3 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="mb-3 whitespace-pre-line text-sm text-emerald-800" role="status">
          {message}
        </p>
      )}
      {tab === "directory" ? (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <input
              className={styles.searchInput}
              placeholder={vi ? "Tìm bác sĩ theo tên, mã, email..." : "Search doctors..."}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
            />
            <select
              className={styles.filterSelect}
              value={specialtyFilter}
              onChange={(event) => {
                setSpecialtyFilter(event.target.value);
                setPage(0);
              }}
            >
              <option value="">
                {vi ? "Mọi chuyên khoa" : "All specialties"}
              </option>
              {specialties.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.tenChuyenKhoa}
                </option>
              ))}
            </select>
            <select
              className={styles.filterSelect}
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(0);
              }}
            >
              <option value="">{vi ? "Mọi trạng thái" : "All statuses"}</option>
              <option value="DANG_CONG_TAC">
                {vi ? "Đang công tác" : "Active"}
              </option>
              <option value="NGUNG_CONG_TAC">
                {vi ? "Ngừng công tác" : "Inactive"}
              </option>
            </select>
          </div>
          <div
            className={`${styles.tableScroll} transition-opacity ${doctorsQuery.isPlaceholderData ? "opacity-60" : ""}`}
          >
            <table className={styles.adminTable}>
              <thead>
                <tr>
                  <th>
                    <button
                      type="button"
                      onClick={() => handleSort("id")}
                      className="group inline-flex items-center gap-1.5 font-bold hover:text-teal-800 transition-colors"
                    >
                      <span>ID / {vi ? "Mã" : "Code"}</span>
                      {renderSortIndicator("id")}
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      onClick={() => handleSort("hoTen")}
                      className="group inline-flex items-center gap-1.5 font-bold hover:text-teal-800 transition-colors"
                    >
                      <span>{vi ? "Bác sĩ" : "Doctor"}</span>
                      {renderSortIndicator("hoTen")}
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      onClick={() => handleSort("email")}
                      className="group inline-flex items-center gap-1.5 font-bold hover:text-teal-800 transition-colors"
                    >
                      <span>Email</span>
                      {renderSortIndicator("email")}
                    </button>
                  </th>
                  <th>{vi ? "Chuyên khoa" : "Specialty"}</th>
                  <th>{vi ? "Lượt khám" : "Visits"}</th>
                  <th>{vi ? "Trạng thái" : "Status"}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pagedDoctors.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-xs text-slate-500">
                      {doctorsQuery.isLoading
                        ? (vi ? "Đang tải danh sách bác sĩ..." : "Loading doctors...")
                        : (vi ? "Không có bác sĩ nào phù hợp." : "No doctors found.")}
                    </td>
                  </tr>
                ) : (
                  pagedDoctors.map((doctor) => (
                    <tr key={doctor.id}>
                      <td className="font-mono text-xs">{doctor.maBacSi}</td>
                      <td>
                        <span className="font-semibold text-slate-800">
                          {doctor.hocVi ? `${doctor.hocVi} ` : ""}
                          {doctor.hoTen}
                        </span>
                        {doctor.chucVu && (
                          <span className="block text-[11px] text-slate-500">
                            {doctor.chucVu}
                          </span>
                        )}
                      </td>
                      <td className="font-mono text-xs text-slate-600">{doctor.email}</td>
                      <td>{doctor.tenChuyenKhoa}</td>
                      <td>{doctor.soLuotDaKham}</td>
                      <td>
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            doctor.trangThai === "DANG_CONG_TAC"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : doctor.ngungCongTacChuaXong
                                ? "bg-amber-50 text-amber-800 border border-amber-200"
                                : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          {doctor.trangThai === "DANG_CONG_TAC"
                            ? vi
                              ? "Đang công tác"
                              : "Active"
                            : doctor.ngungCongTacChuaXong
                              ? vi
                                ? "Ngừng công tác · chưa hoàn tất"
                                : "Inactive · incomplete"
                              : doctor.trangThai === "NGUNG_CONG_TAC"
                                ? vi
                                  ? "Ngừng công tác"
                                  : "Inactive"
                                : doctor.trangThai}
                        </span>
                        {doctor.ngungCongTacChuaXong && (
                          <span className="block text-[11px] text-amber-700">
                            {[
                              doctor.soCaSapToi > 0 &&
                                (vi
                                  ? `Còn ${doctor.soCaSapToi} ca sắp tới`
                                  : `${doctor.soCaSapToi} upcoming shift(s) left`),
                              doctor.trangThaiTaiKhoan !== "VO_HIEU_HOA" &&
                                (vi ? "Tài khoản chưa khoá" : "Account not locked"),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1.5 items-center">
                          <button
                            type="button"
                            className={styles.actionBtnOutline}
                            onClick={() => setSelectedDoctor(doctor)}
                          >
                            <FileText size={13} />
                            {vi ? "Hồ sơ" : "Profile"}
                          </button>
                          {doctor.trangThai === "DANG_CONG_TAC" ? (
                            <button
                              type="button"
                              className={styles.actionBtnDanger}
                              onClick={() => void openDeactivate(doctor)}
                            >
                              <Lock size={13} />
                              {vi ? "Ngừng" : "Deactivate"}
                            </button>
                          ) : (
                            <>
                              {doctor.ngungCongTacChuaXong && (
                                <button
                                  type="button"
                                  className={styles.actionBtnDanger}
                                  onClick={() => void openDeactivate(doctor)}
                                >
                                  <AlertTriangle size={13} />
                                  {vi ? "Hoàn tất ngừng công tác" : "Finish deactivation"}
                                </button>
                              )}
                              <button
                                type="button"
                                className={styles.actionBtnSuccess}
                                onClick={() => setReactivatingDoctor(doctor)}
                              >
                                <RotateCcw size={13} />
                                {vi ? "Công tác lại" : "Reactivate"}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalElements={totalElements}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      ) : (
        <DoctorReviewsTab vi={vi} />
      )}
      {selectedDoctor && (
        <DoctorProfileModal
          key={selectedDoctor.id}
          doctor={selectedDoctor}
          vi={vi}
          onClose={() => {
            setSelectedDoctor(null);
            setOpenAtPhotos(false);
          }}
          fail={fail}
          notifySuccess={notifySuccess}
          scrollToPhotos={openAtPhotos}
        />
      )}
      {deactivatingDoctor && (
        <DeactivateDoctorModal
          // The row refetched after a failed run says what is still left
          target={{
            ...deactivatingDoctor,
            doctor:
              allDoctors.find((d) => d.id === deactivatingDoctor.doctor.id) ??
              deactivatingDoctor.doctor,
          }}
          vi={vi}
          onClose={() => setDeactivatingDoctor(null)}
          notifySuccess={notifySuccess}
        />
      )}
      {isAddDoctorOpen && (
        <AddDoctorModal
          vi={vi}
          onClose={closeAddDoctor}
          onAdded={setJustAdded}
          notifySuccess={notifySuccess}
        />
      )}

      {/* Confirm dialog công tác lại */}
      <ConfirmDialog
        isOpen={reactivatingDoctor !== null}
        title={vi ? "Xác nhận tiếp nhận công tác lại" : "Confirm Reactivate Doctor"}
        message={
          reactivatingDoctor
            ? vi
              ? `Mở lại tài khoản và hiển thị lại bác sĩ "${reactivatingDoctor.hoTen}" trên trang đặt lịch? Bác sĩ nhận email báo tài khoản được mở lại. Các ca chưa diễn ra đã hủy khi ngừng công tác sẽ được khôi phục (đổi sang phòng trống của chuyên khoa nếu phòng cũ đã có ca khác); ca nào vướng lịch sẽ được liệt kê.`
              : `Reopen the account of doctor "${reactivatingDoctor.hoTen}" and show them on the booking site again? The doctor gets an email that the account is reopened. Upcoming shifts cancelled at deactivation will be restored (moved to a free room of the specialty if the old room now has another shift); any shift that conflicts will be listed.`
            : ""
        }
        confirmLabel={vi ? "Công tác lại" : "Reactivate"}
        cancelLabel={vi ? "Hủy" : "Cancel"}
        variant="primary"
        isLoading={isReactivating}
        onConfirm={handleConfirmReactivate}
        onCancel={() => setReactivatingDoctor(null)}
      />

      {/* After "Thêm bác sĩ": photos need the new doctor's id, so offer to open the profile */}
      <ConfirmDialog
        isOpen={justAdded !== null}
        title={vi ? "Đã tạo bác sĩ" : "Doctor created"}
        message={
          justAdded
            ? vi
              ? `Đã tạo tài khoản và hồ sơ cho ${justAdded.hoTen} (${justAdded.maBacSi}). Mở hồ sơ để thêm ảnh công tác và ảnh chứng chỉ?`
              : `Created the account and profile for ${justAdded.hoTen} (${justAdded.maBacSi}). Open the profile to add work and certificate photos?`
            : ""
        }
        confirmLabel={vi ? "Thêm ảnh" : "Add photos"}
        cancelLabel={vi ? "Để sau" : "Later"}
        variant="primary"
        icon={<CheckCircle2 size={24} />}
        onConfirm={() => {
          if (justAdded) setSelectedDoctor(toDirectoryRow(justAdded));
          setOpenAtPhotos(true);
          setJustAdded(null);
        }}
        onCancel={() => setJustAdded(null)}
      />
    </section>
  );
}
