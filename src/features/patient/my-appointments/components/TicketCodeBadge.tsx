import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";

const COPIED_RESET_MS = 2000;

/**
 * Mã phiếu khám (maTraCuu) trên thẻ lịch hẹn.
 * Mã hiển thị dạng chữ; nút bên cạnh sao chép mã. Mỗi thẻ giữ trạng thái "đã sao chép" riêng.
 * Phiếu khám mở bằng nút "Xem phiếu khám" của thẻ lịch hẹn, không phải bằng mã.
 */
export function TicketCodeBadge({ code }: { code: string }) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  const handleCopy = async () => {
    setCopyError(false);
    try {
      // navigator.clipboard is undefined over plain http on a LAN IP: that throws into the catch.
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), COPIED_RESET_MS);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  };

  const copyLabel = vi ? `Sao chép mã phiếu khám ${code}` : `Copy ticket code ${code}`;

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px]">
      <span className="text-slate-500">{vi ? "Mã phiếu khám" : "Ticket code"}</span>
      <code className="select-all font-mono font-semibold text-slate-800">{code}</code>
      <button
        type="button"
        aria-label={copyLabel}
        title={copyLabel}
        onClick={() => void handleCopy()}
        className="inline-flex items-center rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700"
      >
        {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
      </button>
      <span aria-live="polite" className={copyError ? "text-rose-600" : "text-emerald-700"}>
        {copied
          ? vi
            ? "Đã sao chép"
            : "Copied"
          : copyError
            ? vi
              ? "Không sao chép được"
              : "Copy failed"
            : ""}
      </span>
    </span>
  );
}
