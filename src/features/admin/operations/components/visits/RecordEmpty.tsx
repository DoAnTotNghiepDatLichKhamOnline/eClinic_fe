import { useLanguage } from "@/shared/context/LanguageContext";

/** Nothing was recorded for this section: muted italic text. */
export function NotRecorded() {
  const { lang } = useLanguage();
  return (
    <p className="text-sm italic text-slate-500">
      {lang === "vi" ? "Không ghi nhận" : "Not recorded"}
    </p>
  );
}

/** The doctor recorded "none" (no prescription, no follow-up): a plain slate chip, not italic. */
export function RecordedNone({ vi, en }: { vi: string; en: string }) {
  const { lang } = useLanguage();
  return (
    <span className="inline-block rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
      {lang === "vi" ? vi : en}
    </span>
  );
}
