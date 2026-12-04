import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { adminBookingService as bookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { PatientDetailModal } from "./PatientDetailModal";
import { MergeRequestsQueue } from "./MergeRequestsQueue";
import { AppointmentQuickLookup } from "./AppointmentQuickLookup";
import { Pagination } from "@/shared/components/ui/Pagination";
import { notifyAuth } from "@/utils/authNotification";
import { formatFullDate } from "@/utils/dateFormatting";
import { RejectLinkDialog } from "./RejectLinkDialog";
import { VISIT_FILTER_PARAMS } from "../visitRoutes";
import type { PendingVerificationItem } from "../operations.types";
import styles from "../../AdminDashboardPage.module.css";

export function AdminPatientsTab() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  // The open profile and the search live in the URL (`patient`, `pq`) so Back from a visit page restores them.
  const urlSearch = searchParams.get("pq") ?? "";
  const [patientSearch, setPatientSearch] = useState(urlSearch);
  const lastWrittenSearch = useRef(urlSearch);
  const [patientPage, setPatientPage] = useState(0);
  const selectedPatientId = Number(searchParams.get("patient")) || null;

  const openPatient = (id: number) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("patient", String(id));
      return next;
    });

  const closePatient = () =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      ["patient", "ptab", ...VISIT_FILTER_PARAMS].forEach((key) => next.delete(key));
      return next;
    });

  const replacePatient = (id: number) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("patient", String(id));
        return next;
      },
      { replace: true },
    );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Follow outside URL changes (Back); our own debounced writes never overwrite what is being typed.
  useEffect(() => {
    if (urlSearch === lastWrittenSearch.current) return;
    lastWrittenSearch.current = urlSearch;
    setPatientSearch(urlSearch);
  }, [urlSearch]);

  // Debounce search 400ms into `pq` (replace: typing is not a history step); page resets only on a real change.
  useEffect(() => {
    const trimmed = patientSearch.trim();
    if (trimmed === urlSearch) return;
    const timer = setTimeout(() => {
      lastWrittenSearch.current = trimmed;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (trimmed) next.set("pq", trimmed);
          else next.delete("pq");
          return next;
        },
        { replace: true },
      );
      setPatientPage(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [patientSearch, urlSearch, setSearchParams]);

  const PAGE_SIZE = 20;

  const patientsQuery = useQuery({
    queryKey: ["booking", "admin-patients", "all", urlSearch],
    queryFn: async () => {
      const firstRes = await bookingService.getHoSoBenhNhanQuanTri({
        tuKhoa: urlSearch || undefined,
        trang: 0,
        kichThuoc: 100,
      });
      const firstPageData = firstRes.duLieu;
      if (!firstPageData) return [];

      let allPatients = [...(firstPageData.noiDung ?? [])];
      const totalPages = firstPageData.tongSoTrang ?? 1;

      if (totalPages > 1) {
        const remainingPromises = [];
        for (let p = 1; p < totalPages; p++) {
          remainingPromises.push(
            bookingService.getHoSoBenhNhanQuanTri({
              tuKhoa: urlSearch || undefined,
              trang: p,
              kichThuoc: 100,
            }),
          );
        }
        const remainingResults = await Promise.all(remainingPromises);
        for (const res of remainingResults) {
          if (res.duLieu?.noiDung) {
            allPatients = allPatients.concat(res.duLieu.noiDung);
          }
        }
      }
      return allPatients;
    },
  });

  type PatientSortField = "id" | "hoTen" | "ngaySinh" | "soDienThoai";
  const [sortField, setSortField] = useState<PatientSortField>("id");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSort = (field: PatientSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const renderSortIndicator = (field: PatientSortField) => {
    if (sortField !== field) {
      return (
        <ArrowUpDown
          size={13}
          className="text-slate-400 opacity-60 group-hover:opacity-100"
        />
      );
    }
    return sortDirection === "asc" ? (
      <ArrowUp size={13} className="text-teal-700" />
    ) : (
      <ArrowDown size={13} className="text-teal-700" />
    );
  };

  const allPatients = patientsQuery.data ?? [];

  const sortedPatients = useMemo(() => {
    const list = [...allPatients];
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
  }, [allPatients, sortField, sortDirection, vi]);

  const totalElements = sortedPatients.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));
  const pagedPatients = useMemo(() => {
    const start = patientPage * PAGE_SIZE;
    return sortedPatients.slice(start, start + PAGE_SIZE);
  }, [sortedPatients, patientPage]);

  const verificationQuery = useQuery({
    queryKey: ["booking", "admin-patient-verification"],
    queryFn: () =>
      bookingService.getHoSoChoXacMinhQuanTri({ trang: 0, kichThuoc: 100 }),
  });

  const showFailure = (cause: unknown) => {
    const errorMsg =
      (cause as { response?: { data?: { thongDiep?: string } } }).response?.data
        ?.thongDiep ??
        (cause instanceof Error
          ? cause.message
          : vi
            ? "Thao tác thất bại."
            : "The operation failed.");
    setError(errorMsg);
    setMessage("");
    notifyAuth("error", vi ? "Thao tác thất bại" : "Operation failed", errorMsg);
  };

  const finish = async (text: string, keys: string[]) => {
    setError("");
    setMessage(text);
    notifyAuth("success", vi ? "Thành công" : "Success", text);
    await Promise.all(
      keys.map((key) => client.invalidateQueries({ queryKey: key.split("|") })),
    );
  };

  const [rejectingLinkId, setRejectingLinkId] = useState<number | null>(null);

  const handlePatientLink = async (id: number, approve: boolean, reason?: string) => {
    try {
      const response = approve
        ? await bookingService.xacMinhLienKetHoSo(id)
        : await bookingService.tuChoiLienKetHoSo(id, {
            lyDo: reason?.trim() || "",
          });
      if (!response.thanhCong) throw new Error(response.thongDiep);
      await finish(response.thongDiep, [
        "booking|admin-patient-verification",
        "booking|admin-patients",
      ]);
      setRejectingLinkId(null);
    } catch (cause) {
      showFailure(cause);
    }
  };

  const pending = verificationQuery.data?.duLieu as
    | {
        noiDung?: PendingVerificationItem[];
      }
    | undefined;

  return (
    <>
      {error && (
        <p role="alert" className="mb-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mb-3 text-sm text-emerald-800">
          {message}
        </p>
      )}

      <AppointmentQuickLookup onMessage={setMessage} onError={setError} />

      <h3 className="mb-2 font-semibold">
        {vi ? "Liên kết chờ xác minh" : "Pending profile links"}
      </h3>
      {(pending?.noiDung ?? []).map((item) => (
        <article
          className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 py-3"
          key={item.id ?? item.hoSo?.id}
        >
          <div>
            <strong>{item.hoSo?.hoTen ?? item.taiKhoan?.hoTen}</strong>
            <p className="text-xs text-slate-600">
              {item.taiKhoan?.email ?? item.taiKhoan?.soDienThoai} · {vi ? "Khớp tên" : "Name match"}:{" "}
              {item.khopHoTen ? "✓" : "—"} ·{" "}
              {vi ? "Khớp điện thoại" : "Phone match"}:{" "}
              {item.khopSoDienThoai ? "✓" : "—"} ·{" "}
              {vi ? "Khớp ngày sinh" : "Date of birth match"}:{" "}
              {item.khopNgaySinh ? "✓" : "—"}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              className={styles.actionBtn}
              type="button"
              onClick={() =>
                void handlePatientLink(item.hoSo?.id ?? item.id ?? 0, true)
              }
            >
              {vi ? "Duyệt" : "Approve"}
            </button>
            <button
              className={styles.actionBtnDanger}
              type="button"
              onClick={() => setRejectingLinkId(item.hoSo?.id ?? item.id ?? 0)}
            >
              {vi ? "Từ chối" : "Reject"}
            </button>
          </div>
        </article>
      ))}
      <MergeRequestsQueue />
      <div className="my-5 flex gap-2">
        <input
          className={styles.searchInput}
          value={patientSearch}
          onChange={(event) => {
            setPatientSearch(event.target.value);
            setPatientPage(0);
          }}
          placeholder={
            vi
              ? "Tìm tên, điện thoại, CCCD đủ 12 số, mã BN..."
              : "Search name, phone, full 12-digit ID, BN code..."
          }
        />
      </div>
      <div className={styles.tableScroll}>
        <table className={styles.adminTable}>
          <thead>
            <tr>
              <th>
                <button
                  type="button"
                  onClick={() => handleSort("id")}
                  className="group inline-flex items-center gap-1.5 font-bold hover:text-teal-800 transition-colors"
                >
                  <span>ID</span>
                  {renderSortIndicator("id")}
                </button>
              </th>
              <th>
                <button
                  type="button"
                  onClick={() => handleSort("hoTen")}
                  className="group inline-flex items-center gap-1.5 font-bold hover:text-teal-800 transition-colors"
                >
                  <span>{vi ? "Bệnh nhân" : "Patient"}</span>
                  {renderSortIndicator("hoTen")}
                </button>
              </th>
              <th>
                <button
                  type="button"
                  onClick={() => handleSort("ngaySinh")}
                  className="group inline-flex items-center gap-1.5 font-bold hover:text-teal-800 transition-colors"
                >
                  <span>{vi ? "Ngày sinh" : "Birth date"}</span>
                  {renderSortIndicator("ngaySinh")}
                </button>
              </th>
              <th>
                <button
                  type="button"
                  onClick={() => handleSort("soDienThoai")}
                  className="group inline-flex items-center gap-1.5 font-bold hover:text-teal-800 transition-colors"
                >
                  <span>{vi ? "Điện thoại" : "Phone"}</span>
                  {renderSortIndicator("soDienThoai")}
                </button>
              </th>
              <th>{vi ? "CCCD" : "National ID"}</th>
              <th>{vi ? "Lịch hẹn" : "Appointments"}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {pagedPatients.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-6 text-xs text-slate-500">
                  {patientsQuery.isLoading
                    ? (vi ? "Đang tải hồ sơ bệnh nhân..." : "Loading patients...")
                    : (vi ? "Không tìm thấy hồ sơ nào." : "No patient records found.")}
                </td>
              </tr>
            ) : (
              pagedPatients.map((patient) => (
                <tr key={patient.id}>
                  <td>{patient.id}</td>
                  <td className="font-medium text-slate-800">
                    {patient.hoTen}
                    {patient.maNguoiBenh && (
                      <span className="block font-mono text-[11px] font-normal text-slate-500">
                        {patient.maNguoiBenh}
                      </span>
                    )}
                  </td>
                  <td>{formatFullDate(patient.ngaySinh, lang)}</td>
                  <td>{patient.soDienThoai ?? "—"}</td>
                  <td>{patient.cccdChe ?? "—"}</td>
                  <td>{patient.soLichHen ?? "—"}</td>
                  <td>
                    <button
                      className={styles.actionBtn}
                      type="button"
                      onClick={() => openPatient(patient.id)}
                    >
                      {vi ? "Chi tiết" : "Details"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={patientPage}
        totalPages={totalPages}
        totalElements={totalElements}
        pageSize={PAGE_SIZE}
        onPageChange={setPatientPage}
      />
      {selectedPatientId !== null && (
        <PatientDetailModal
          patientId={selectedPatientId}
          onClose={closePatient}
          onSaved={(msg) => setMessage(msg)}
          onError={showFailure}
          onMerged={replacePatient}
        />
      )}

      {rejectingLinkId !== null && (
        <RejectLinkDialog
          onCancel={() => setRejectingLinkId(null)}
          onConfirm={(reason) => handlePatientLink(rejectingLinkId, false, reason)}
        />
      )}
    </>
  );
}
