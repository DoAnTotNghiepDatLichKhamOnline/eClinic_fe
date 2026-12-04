import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, History, RotateCcw } from "lucide-react";
import { adminBookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { MedicalRecordHistoryModal } from "@/shared/components/medical/MedicalRecordHistoryModal";
import { PrescriptionPrintButton } from "@/shared/components/print/prescription/PrescriptionPrintButton";
import { fromLanKhamQuanTri } from "@/shared/components/print/visit/printVisitData";
import { VisitRecordPrintButton } from "@/shared/components/print/visit-record/VisitRecordPrintButton";
import { getApiErrorMessage } from "@/utils/apiError";
import { formatDateTime, formatFullDate } from "@/utils/dateFormatting";
import { RELATION_LABELS, SEX_LABELS, timeOf } from "../../appointmentLabels";
import { patientHistoryPath, visitDetailPath, type VisitNavState } from "../../visitRoutes";
import { AppointmentStatusPill } from "../appointments/AppointmentStatusPill";
import { VisitRecordSections } from "./VisitRecordSections";
import { EditedPill } from "./EditedPill";
import styles from "../../../AdminDashboardPage.module.css";

const parseId = (value: string | undefined) => {
  const id = Number(value);
  return value && Number.isInteger(id) && id > 0 ? id : null;
};

const isNotFound = (cause: unknown) =>
  (cause as { response?: { status?: number } } | null)?.response?.status === 404;

/** One completed visit, read-only, as a full page under Patient Management. */
export function AdminVisitDetailPage() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const t = (viText: string, enText: string) => (vi ? viText : enText);
  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state as VisitNavState | null;
  const params = useParams();
  const patientId = parseId(params.patientId);
  const visitId = parseId(params.visitId);
  const [historyOpen, setHistoryOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ["booking", "admin-patient-visits", "detail", patientId, visitId],
    queryFn: () => adminBookingService.getChiTietLanKhamQuanTri(patientId!, visitId!),
    enabled: patientId != null && visitId != null,
    placeholderData: keepPreviousData,
    retry: (count, cause) => !isNotFound(cause) && count < 2,
  });

  const data = detailQuery.data?.duLieu;
  const edited = !!data?.ketQua?.ngaySuaCuoi;
  const printData = useMemo(() => (data ? fromLanKhamQuanTri(data) : null), [data]);

  // Same key as MedicalRecordHistoryModal, so opening the panel reuses this fetch.
  const historyQuery = useQuery({
    queryKey: ["medical-record-history", "admin", visitId],
    queryFn: () => adminBookingService.getLichSuSuaBenhAnQuanTri(visitId!),
    enabled: edited && visitId != null,
  });
  const lastEditor = historyQuery.data?.duLieu?.cacLanSua[0]?.bacSi.hoTen;

  // In-app arrival: one step back to the list with its filters. Shared link: the patient's history.
  const goBack = () =>
    navState?.from
      ? navigate(-1)
      : navigate(patientId ? patientHistoryPath(patientId) : "/admin/patients");

  const goToVisit = (id: number | null) =>
    id != null &&
    patientId != null &&
    navigate(visitDetailPath(patientId, id), { replace: true, state: navState });

  const backButton = (
    <button type="button" className={styles.actionBtnOutline} onClick={goBack}>
      <ArrowLeft size={14} aria-hidden="true" />
      {t("Quay lại", "Back")}
    </button>
  );

  const notFound =
    patientId == null || visitId == null || (detailQuery.isError && isNotFound(detailQuery.error));

  if (notFound) {
    return (
      <section className={styles.sectionCard}>
        <div className="py-10 text-center">
          <h2 className="text-lg font-bold text-slate-900">
            {t("Không tìm thấy lượt khám", "Visit not found")}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {t(
              "Lượt khám này không tồn tại, chưa hoàn thành hoặc không thuộc hồ sơ bệnh nhân này.",
              "This visit does not exist, is not completed, or belongs to another patient.",
            )}
          </p>
          <div className="mt-4 flex justify-center">{backButton}</div>
        </div>
      </section>
    );
  }

  if (detailQuery.isError && !data) {
    return (
      <section className={styles.sectionCard}>
        <div className="mb-4">{backButton}</div>
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>
            {getApiErrorMessage(
              detailQuery.error,
              t("Không tải được lượt khám.", "Could not load the visit."),
            )}
          </span>
          <button
            type="button"
            className={styles.actionBtnDanger}
            onClick={() => void detailQuery.refetch()}
          >
            <RotateCcw size={13} aria-hidden="true" />
            {t("Thử lại", "Retry")}
          </button>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className={styles.sectionCard} aria-busy="true">
        <div className="mb-5 h-8 w-28 animate-pulse rounded-lg bg-slate-200" />
        <div className="space-y-2 border-b border-slate-200 pb-5">
          <div className="h-6 w-64 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded bg-slate-100" />
        </div>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="space-y-2 border-b border-slate-100 py-4">
            <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
            <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </section>
    );
  }

  const { lichHen, hoSoBenhNhan: patient, ketQua } = data;
  const sex = patient.gioiTinh ? SEX_LABELS[patient.gioiTinh] : null;
  const doctor = [lichHen.bacSi?.hocVi, lichHen.bacSi?.hoTen].filter(Boolean).join(" ");
  const relation = lichHen.nguoiGiamHo?.quanHe
    ? RELATION_LABELS[lichHen.nguoiGiamHo.quanHe]
    : null;
  const patientFacts = [
    patient.tuoi != null ? `${patient.tuoi} ${t("tuổi", "y/o")}` : null,
    patient.ngaySinh ? formatFullDate(patient.ngaySinh, lang) : null,
    sex ? (vi ? sex.vi : sex.en) : null,
  ].filter(Boolean);

  return (
    <section
      className={`${styles.sectionCard} transition-opacity ${detailQuery.isPlaceholderData ? "opacity-60" : ""}`}
      aria-busy={detailQuery.isFetching}
    >
      <nav
        aria-label={t("Điều hướng lượt khám", "Visit navigation")}
        className="mb-5 flex flex-wrap items-center justify-between gap-2"
      >
        {backButton}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={styles.actionBtnOutline}
            disabled={data.idLanKhamCuHon == null}
            onClick={() => goToVisit(data.idLanKhamCuHon)}
          >
            <ChevronLeft size={14} aria-hidden="true" />
            {t("Lần khám cũ hơn", "Older visit")}
          </button>
          <button
            type="button"
            className={styles.actionBtnOutline}
            disabled={data.idLanKhamMoiHon == null}
            onClick={() => goToVisit(data.idLanKhamMoiHon)}
          >
            {t("Lần khám mới hơn", "Newer visit")}
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      </nav>

      <header className="border-b border-slate-200 pb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="break-words text-xl font-bold text-slate-900">{patient.hoTen}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
              {patient.maNguoiBenh && (
                <span className="font-mono font-semibold text-slate-800">
                  {patient.maNguoiBenh}
                </span>
              )}
              {patientFacts.length > 0 && <span>{patientFacts.join(" · ")}</span>}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex flex-wrap justify-end gap-2">
              <VisitRecordPrintButton
                visits={printData ? [printData] : null}
                documentTitle={`ho-so-kham-${lichHen.maLuotKham ?? lichHen.maTraCuu}`}
                className={styles.actionBtnOutline}
                iconClassName="w-3.5 h-3.5"
              />
              <PrescriptionPrintButton
                data={printData}
                className={styles.actionBtnOutline}
                iconClassName="w-3.5 h-3.5"
              />
            </div>
            <span className="text-xs font-medium text-slate-500">{t("Chỉ xem", "View only")}</span>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0">
            <dt className="text-xs font-medium text-slate-500">{t("Thời gian khám", "Visit time")}</dt>
            <dd className="mt-0.5 text-slate-800">
              {formatFullDate(lichHen.gioKhamDuKien, lang)}{" "}
              <span className="tabular-nums text-slate-600">
                {timeOf(lichHen.gioBatDauKhung)}–{timeOf(lichHen.gioKetThucKhung)}
              </span>
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-slate-500">{t("Bác sĩ · Chuyên khoa", "Doctor · Specialty")}</dt>
            <dd className="mt-0.5 break-words text-slate-800">
              {doctor || "—"}
              {lichHen.chuyenKhoa && (
                <span className="block text-xs text-slate-600">{lichHen.chuyenKhoa.ten}</span>
              )}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-slate-500">{t("Phòng khám", "Room")}</dt>
            <dd className="mt-0.5 break-words text-slate-800">
              {lichHen.phongKham?.tenPhong ?? "—"}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-slate-500">{t("Mã lượt khám", "Visit code")}</dt>
            <dd className="mt-0.5 space-y-1">
              <span className="block font-mono text-sm font-semibold text-slate-800">
                {lichHen.maLuotKham ?? "—"}
              </span>
              <span className="block font-mono text-xs text-slate-500">{lichHen.maTraCuu}</span>
              <AppointmentStatusPill status={lichHen.trangThai} />
            </dd>
          </div>
        </dl>

        {lichHen.nguoiGiamHo && (
          <p className="mt-3 text-sm text-slate-700">
            <span className="font-medium text-slate-500">{t("Người giám hộ:", "Guardian:")}</span>{" "}
            {lichHen.nguoiGiamHo.hoTen}
            {relation && ` (${vi ? relation.vi : relation.en})`}
            {lichHen.nguoiGiamHo.soDienThoai && ` · ${lichHen.nguoiGiamHo.soDienThoai}`}
          </p>
        )}

        {edited && ketQua?.ngaySuaCuoi && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <EditedPill />
            <span>
              {t("lần cuối", "last")} {formatDateTime(ketQua.ngaySuaCuoi, lang)}
              {lastEditor && ` · ${lastEditor}`}
            </span>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
            >
              <History size={13} aria-hidden="true" />
              {t("Xem lịch sử chỉnh sửa", "View edit history")}
            </button>
          </div>
        )}
      </header>

      <div className="pt-4">
        {ketQua ? (
          <VisitRecordSections ketQua={ketQua} ageYears={patient.tuoi} />
        ) : (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-6 text-center">
            <p className="font-semibold text-amber-900">
              {t("Bác sĩ chưa nhập hồ sơ khám", "The doctor hasn't entered the visit record yet")}
            </p>
            <p className="mt-1 text-sm text-amber-800">
              {vi
                ? `Bác sĩ ${doctor || "phụ trách"} chưa ghi kết quả cho lượt khám này.`
                : `${doctor || "The doctor"} has not recorded a result for this visit.`}
            </p>
          </div>
        )}
      </div>

      {historyOpen && visitId != null && (
        <MedicalRecordHistoryModal
          idLichHen={visitId}
          role="admin"
          onClose={() => setHistoryOpen(false)}
        />
      )}
    </section>
  );
}
