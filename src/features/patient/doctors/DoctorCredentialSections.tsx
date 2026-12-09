import type { ReactNode } from "react";
import { BadgeCheck, BookOpen, ScrollText, Trophy, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { BacSiChiTietResponse } from "@/types/catalog.type";
import { formatFullDate } from "@/utils/dateFormatting";
import styles from "./DoctorPages.module.css";

interface SectionCardProps {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}

/** One topic per card, in the page's existing card and heading style. */
export function SectionCard({ icon: Icon, title, children }: SectionCardProps) {
  return (
    <div className={styles.contentCard}>
      <h2 className={styles.sectionHeading} style={{ marginTop: 0 }}>
        <Icon size={19} color="#1a7a67" aria-hidden="true" />
        {title}
      </h2>
      {children}
    </div>
  );
}

interface TimelineCardProps {
  icon: LucideIcon;
  title: string;
  items: string[] | undefined;
}

/** A line-list card; renders nothing when the list is empty. */
export function TimelineCard({ icon: Icon, title, items }: TimelineCardProps) {
  if (!items?.length) return null;
  return (
    <SectionCard icon={Icon} title={title}>
      <div className={styles.timeline}>
        {items.map((item, idx) => (
          <div key={idx} className={styles.timelineItem}>
            <Icon size={16} className={styles.timelineIcon} aria-hidden="true" />
            <span className={styles.timelineText}>{item}</span>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/**
 * Verified credentials of the public doctor page: certifications, awards, research and the
 * practice license. Each card is hidden when it has no data.
 */
export function DoctorCredentialSections({ doctor }: { doctor: BacSiChiTietResponse }) {
  const { t, lang } = useLanguage();

  const license = [
    { label: t({ en: "License number", vi: "Số giấy phép" }), value: doctor.soGiayPhep },
    {
      label: t({ en: "Issue date", vi: "Ngày cấp" }),
      value: doctor.ngayCapGiayPhep ? formatFullDate(doctor.ngayCapGiayPhep, lang) : null,
    },
    { label: t({ en: "Issued by", vi: "Nơi cấp" }), value: doctor.noiCapGiayPhep },
  ].filter((entry) => entry.value);

  return (
    <>
      <TimelineCard
        icon={BadgeCheck}
        title={t({ en: "Certifications", vi: "Chứng chỉ chuyên môn" })}
        items={doctor.chungChi}
      />
      <TimelineCard
        icon={Trophy}
        title={t({ en: "Awards & honours", vi: "Giải thưởng & thành tích" })}
        items={doctor.giaiThuong}
      />
      <TimelineCard
        icon={BookOpen}
        title={t({ en: "Research & publications", vi: "Công trình nghiên cứu" })}
        items={doctor.congTrinhNghienCuu}
      />

      {(license.length > 0 || doctor.phamViHanhNghe) && (
        <SectionCard
          icon={ScrollText}
          title={t({ en: "Practice license", vi: "Giấy phép hành nghề" })}
        >
          {/* Same top gap as the timelines under a heading. */}
          <div className={styles.details} style={{ marginTop: 8, marginBottom: 0 }}>
            {license.map((entry) => (
              <div key={entry.label} className={styles.detail}>
                <span>{entry.label}</span>
                <strong>{entry.value}</strong>
              </div>
            ))}
            {doctor.phamViHanhNghe && (
              <div className={styles.detail} style={{ gridColumn: "1 / -1" }}>
                <span>{t({ en: "Scope of practice", vi: "Phạm vi hành nghề" })}</span>
                <strong style={{ whiteSpace: "pre-line" }}>{doctor.phamViHanhNghe}</strong>
              </div>
            )}
          </div>
        </SectionCard>
      )}
    </>
  );
}
