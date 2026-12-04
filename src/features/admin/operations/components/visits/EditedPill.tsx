import { useLanguage } from "@/shared/context/LanguageContext";

/** "Edited" marker of a visit record whose original was changed: text, not colour alone. */
export function EditedPill() {
  const { lang } = useLanguage();
  return (
    <span className="inline-block whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
      {lang === "vi" ? "Đã chỉnh sửa" : "Edited"}
    </span>
  );
}
