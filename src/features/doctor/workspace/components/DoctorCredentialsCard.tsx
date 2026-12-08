import { Lock } from "lucide-react";
import { AvatarImage } from "@/shared/components/ui/AvatarImage";
import { useAuth } from "@/shared/context/AuthContext";
import type { HoSoCaNhanResponse } from "@/types/auth.type";
import type { HoSoBacSiQuanTriResponse } from "@/types/catalog.type";
import type { Lang } from "@/types/i18n";
import styles from "../../DoctorWorkspace.module.css";
import { DoctorCertificationsReadOnly } from "./DoctorCertificationsReadOnly";

interface DoctorCredentialsCardProps {
  profile: HoSoBacSiQuanTriResponse;
  account: HoSoCaNhanResponse | null;
  lang: Lang;
}

/** Identity and the admin-verified credentials (license, degree, certificates): read-only for the doctor. */
export function DoctorCredentialsCard({ profile, account, lang }: DoctorCredentialsCardProps) {
  const { user } = useAuth();
  const vi = lang === "vi";
  const notSpecified = vi ? "Chưa cập nhật" : "Not specified";
  const name = profile.hoTen || account?.hoTen || user?.name;

  return (
    <section className={styles.panel}>
      <div className={styles.profileHeading}>
        <div className={`${styles.profileAvatar} overflow-hidden`}>
          <AvatarImage
            src={account?.anhDaiDien || profile.anhDaiDien || user?.avatarUrl}
            alt={name || "Doctor"}
            fallbackInitials={(name || "BS")
              .split(/\s+/)
              .slice(0, 2)
              .map((part: string) => part[0])
              .join("")
              .toUpperCase()}
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <h2>{name || (vi ? "Bác sĩ eClinic" : "eClinic Doctor")}</h2>
          <div className="flex items-center gap-2">
            <span className={styles.statusBadge}>
              {profile.trangThai === "DANG_CONG_TAC" || !profile.trangThai
                ? vi
                  ? "Đang công tác"
                  : "Active"
                : vi
                  ? "Ngưng công tác"
                  : "Inactive"}
            </span>
            <span className="text-xs text-ink-soft">Mã BS: {profile.maBacSi || "—"}</span>
          </div>
        </div>
      </div>

      <h3 className="mb-1.5 mt-3.5 flex items-center gap-1.5 text-[13px] uppercase tracking-[0.5px] text-ink-soft">
        <Lock size={13} aria-hidden="true" />
        {vi ? "Thông tin thẩm định bởi Quản trị viên (Chỉ xem)" : "Admin-Verified Credentials (Read-Only)"}
      </h3>

      <dl className={styles.profileGrid}>
        <div>
          <dt>{vi ? "Email tài khoản" : "Account Email"}</dt>
          <dd>{profile.email || account?.email || user?.email || "—"}</dd>
        </div>
        <div>
          <dt>{vi ? "Số điện thoại" : "Phone"}</dt>
          <dd>{profile.soDienThoai || account?.soDienThoai || user?.phone || "—"}</dd>
        </div>
        <div>
          <dt>{vi ? "Chuyên khoa" : "Specialty"}</dt>
          <dd>
            {profile.tenChuyenKhoa || account?.bacSi?.tenChuyenKhoa || user?.specialty || notSpecified}
          </dd>
        </div>
        <div>
          <dt>{vi ? "Học vị / Chức vụ" : "Degree / Title"}</dt>
          <dd>
            {[profile.hocVi, profile.chucVu].filter(Boolean).join(" · ") ||
              account?.bacSi?.hocVi ||
              user?.degree ||
              notSpecified}
          </dd>
        </div>
        <div>
          <dt>{vi ? "Chứng chỉ hành nghề" : "Practicing License"}</dt>
          <dd>{profile.soGiayPhep || "—"}</dd>
        </div>
        <div>
          <dt>{vi ? "Năm bắt đầu hành nghề" : "Practicing Since"}</dt>
          <dd>
            {profile.namBatDauHanhNghe
              ? `${profile.namBatDauHanhNghe} (${new Date().getFullYear() - profile.namBatDauHanhNghe} ${vi ? "năm kinh nghiệm" : "yrs experience"})`
              : profile.soNamKinhNghiem
                ? `${profile.soNamKinhNghiem} ${vi ? "năm" : "years"}`
                : "—"}
          </dd>
        </div>
        <div>
          <dt>{vi ? "Nơi cấp giấy phép" : "License Issuer"}</dt>
          <dd>{profile.noiCapGiayPhep || "—"}</dd>
        </div>
        <div>
          <dt>{vi ? "Phạm vi hành nghề" : "Practicing Scope"}</dt>
          <dd>{profile.phamViHanhNghe || "—"}</dd>
        </div>
        <DoctorCertificationsReadOnly profile={profile} lang={lang} />
      </dl>
    </section>
  );
}
