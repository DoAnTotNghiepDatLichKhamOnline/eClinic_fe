import { createPortal } from "react-dom";
import { Building2, ExternalLink, GraduationCap, Stethoscope } from "lucide-react";
import type { Lang } from "@/types/i18n";
import type { BacSiResponse } from "@/types/catalog.type";
import { useChiTietBacSi } from "@/hooks/useCatalog";
import { Modal } from "@/shared/components/ui/Modal";
import { Button, ButtonLink } from "@/shared/components/ui/Button";
import { getDoctorLanguageLabel } from "@/utils/doctorLanguages";
import {
  DoctorCredentialSections,
  SectionCard,
  TimelineCard,
} from "../../doctors/DoctorCredentialSections";
import styles from "../../doctors/DoctorPages.module.css";
import { DoctorAvatar, DoctorRating, getDoctorDisplayName } from "./DoctorOptionCard";

interface DoctorDetailModalProps {
  lang: Lang;
  /** Bác sĩ lấy từ danh sách của bước đặt lịch; null khi hộp thoại đóng. */
  doctor: BacSiResponse | null;
  isSelected: boolean;
  onClose: () => void;
  onSelect: () => void;
}

/**
 * Hồ sơ rút gọn của bác sĩ trong bước đặt lịch. Phần đầu hiện ngay từ dữ liệu danh sách,
 * phần chi tiết tải bằng useChiTietBacSi. Portal ra body dưới lớp z-[110] để nằm trên
 * header trang chủ (z-100) và bong bóng chat (z-80).
 */
export function DoctorDetailModal({
  lang,
  doctor,
  isSelected,
  onClose,
  onSelect,
}: DoctorDetailModalProps) {
  const { bacSi, isLoading, isError, refetch } = useChiTietBacSi(doctor?.id);

  if (!doctor) return null;

  const vi = lang === "vi";
  const displayName = getDoctorDisplayName(doctor);

  return createPortal(
    <div className="relative z-[110]">
      <Modal
        isOpen
        onClose={onClose}
        closeOnBackdropClick
        maxWidth="lg"
        title={vi ? "Thông tin bác sĩ" : "Doctor details"}
        footer={
          <>
            <ButtonLink
              variant="outline"
              size="sm"
              href={`/doctors/${doctor.id}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={14} aria-hidden="true" />
              {vi ? "Xem trang hồ sơ" : "Open full profile"}
            </ButtonLink>
            {isSelected ? (
              <Button variant="primary" size="sm" type="button" onClick={onClose}>
                {vi ? "Đóng" : "Close"}
              </Button>
            ) : (
              <Button variant="primary" size="sm" type="button" onClick={onSelect}>
                {vi ? "Chọn bác sĩ này" : "Choose this doctor"}
              </Button>
            )}
          </>
        }
      >
        {/* Phần đầu: dữ liệu danh sách, hiện ngay */}
        <div className="flex gap-4 items-start">
          <DoctorAvatar doctor={doctor} className="w-16 h-16" />
          <div className="min-w-0 space-y-1.5">
            <p className="text-base font-bold text-slate-900 break-words">{displayName}</p>
            {doctor.chucVu && <p className="text-sm text-slate-600">{doctor.chucVu}</p>}
            <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              {doctor.tenChuyenKhoa}
            </span>
            <DoctorRating doctor={doctor} lang={lang} variant="badge" />
          </div>
        </div>
        {doctor.gioiThieuNgan && (
          <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm italic text-slate-600">
            {doctor.gioiThieuNgan}
          </p>
        )}

        {isError ? (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700"
          >
            <span>
              {vi ? "Không thể tải hồ sơ bác sĩ." : "Could not load the doctor's profile."}
            </span>
            <button
              type="button"
              onClick={() => void refetch()}
              className="min-h-9 font-semibold underline"
            >
              {vi ? "Thử lại" : "Retry"}
            </button>
          </div>
        ) : isLoading || !bacSi ? (
          <div className="mt-4 space-y-3" aria-busy="true">
            <span className="sr-only" role="status">
              {vi ? "Đang tải hồ sơ bác sĩ…" : "Loading doctor profile…"}
            </span>
            <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : (
          <>
            {/* Module class thắng Tailwind, nên lề phải đặt bằng style */}
            <div className={styles.details} style={{ marginTop: 16, marginBottom: 16 }}>
              <div className={styles.detail}>
                <span>{vi ? "Học vị" : "Qualification"}</span>
                <strong>{bacSi.hocVi || (vi ? "Bác sĩ" : "Doctor")}</strong>
              </div>
              <div className={styles.detail}>
                <span>{vi ? "Chuyên khoa" : "Specialty"}</span>
                <strong>{bacSi.tenChuyenKhoa}</strong>
              </div>
              <div className={styles.detail}>
                <span>{vi ? "Kinh nghiệm" : "Experience"}</span>
                <strong>
                  {typeof bacSi.soNamKinhNghiem === "number" && bacSi.soNamKinhNghiem > 0
                    ? `${bacSi.soNamKinhNghiem} ${vi ? "năm" : "years"}`
                    : vi
                      ? "Đang cập nhật"
                      : "Updating"}
                </strong>
              </div>
              {bacSi.ngonNguKham?.length ? (
                <div className={styles.detail}>
                  <span>{vi ? "Ngôn ngữ khám" : "Languages"}</span>
                  <strong>
                    {bacSi.ngonNguKham.map((code) => getDoctorLanguageLabel(code, vi)).join(", ")}
                  </strong>
                </div>
              ) : null}
            </div>

            {bacSi.linhVucKhamChua?.length ? (
              <SectionCard
                icon={Stethoscope}
                title={
                  vi
                    ? "Lĩnh vực khám & Điều trị chuyên sâu"
                    : "Areas of expertise & Clinical care"
                }
              >
                <div className={styles.tagGrid}>
                  {bacSi.linhVucKhamChua.map((item, idx) => (
                    <span key={idx} className={styles.tagItem}>
                      {item}
                    </span>
                  ))}
                </div>
              </SectionCard>
            ) : null}
            <TimelineCard
              icon={GraduationCap}
              title={vi ? "Quá trình đào tạo & Bằng cấp" : "Education & Qualifications"}
              items={bacSi.quaTrinhDaoTao}
            />
            <TimelineCard
              icon={Building2}
              title={
                vi
                  ? "Quá trình công tác & Kinh nghiệm làm việc"
                  : "Work Experience & Appointments"
              }
              items={bacSi.quaTrinhCongTac}
            />
            <DoctorCredentialSections doctor={bacSi} />
          </>
        )}
      </Modal>
    </div>,
    document.body,
  );
}
