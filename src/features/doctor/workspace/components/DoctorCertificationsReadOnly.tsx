import type { HoSoBacSiQuanTriResponse } from "@/types/catalog.type";
import type { Lang } from "@/types/i18n";

interface DoctorCertificationsReadOnlyProps {
  profile: HoSoBacSiQuanTriResponse | null | undefined;
  lang: Lang;
}

/**
 * Certifications in the doctor's read-only "verified by admin" list. Only admins edit them,
 * like the license. English falls back to the Vietnamese list, as the public page does.
 */
export function DoctorCertificationsReadOnly({ profile, lang }: DoctorCertificationsReadOnlyProps) {
  const vi = profile?.chungChi ?? [];
  const en = profile?.chungChiEn ?? [];
  const items = lang === "en" && en.length > 0 ? en : vi;

  return (
    <div style={{ gridColumn: "1 / -1" }}>
      <dt>{lang === "vi" ? "Chứng chỉ / Văn bằng" : "Certifications"}</dt>
      <dd>
        {items.length > 0 ? (
          <ul style={{ margin: 0, paddingLeft: 18, fontWeight: 400 }}>
            {items.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        ) : (
          "—"
        )}
      </dd>
    </div>
  );
}
