import { AlertTriangle, RefreshCw } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import styles from "../../DoctorWorkspace.module.css";
import { useDoctorSelfProfile } from "../hooks/useDoctorSelfProfile";
import { DoctorCredentialsCard } from "./DoctorCredentialsCard";
import { DoctorPhotosCard } from "./DoctorPhotosCard";
import { DoctorSelfProfileCard } from "./DoctorSelfProfileCard";

/** Panel-shaped placeholder shown while the profile loads. */
function PanelPlaceholder({ rows }: { rows: number }) {
  return (
    <section className={styles.panel} aria-hidden="true">
      <div className="grid animate-pulse gap-3">
        <div className="h-5 w-1/3 rounded bg-slate-200" />
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="h-4 rounded bg-slate-100" />
        ))}
      </div>
    </section>
  );
}

export function DoctorProfileSection() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { account, profile, profileQuery, saveProfile, refetchProfile } = useDoctorSelfProfile();

  const renderBody = () => {
    if (profileQuery.isPending) {
      return (
        <div className="grid gap-[18px]" role="status" aria-label={vi ? "Đang tải hồ sơ" : "Loading profile"}>
          <PanelPlaceholder rows={4} />
          <PanelPlaceholder rows={6} />
          <PanelPlaceholder rows={3} />
        </div>
      );
    }
    if (!profile) {
      return (
        <section className={styles.panel} role="alert">
          <div className="flex flex-wrap items-start gap-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800">
                {vi ? "Không tải được hồ sơ của bạn." : "Your profile could not be loaded."}
              </p>
              <p className="mt-1 text-[13px] text-ink-soft">
                {vi
                  ? "Kiểm tra kết nối mạng rồi thử lại. Nếu vẫn lỗi, hãy liên hệ quản trị viên."
                  : "Check your connection and try again. If it keeps failing, contact an administrator."}
              </p>
            </div>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => void profileQuery.refetch()}
              disabled={profileQuery.isFetching}
            >
              <RefreshCw size={14} aria-hidden="true" />
              {vi ? "Thử lại" : "Try again"}
            </button>
          </div>
        </section>
      );
    }
    return (
      <>
        <DoctorCredentialsCard profile={profile} account={account} lang={lang} />
        <DoctorSelfProfileCard
          profile={profile}
          vi={vi}
          saveProfile={saveProfile}
          refetchProfile={refetchProfile}
        />
        <DoctorPhotosCard photos={profile.anh ?? []} lang={lang} />
      </>
    );
  };

  return (
    <section className={styles.workspace}>
      <div className={styles.pageHeading}>
        <div>
          <h1>{vi ? "Hồ sơ cá nhân" : "Doctor Profile"}</h1>
          <p>
            {vi
              ? "Xem thông tin hành nghề và tự quản lý phần giới thiệu, chuyên môn cá nhân."
              : "Review practicing credentials and manage your personal bio and research."}
          </p>
        </div>
      </div>
      {renderBody()}
    </section>
  );
}
