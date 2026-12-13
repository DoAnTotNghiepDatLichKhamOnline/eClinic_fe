import { useState } from "react";
import { ScanLine } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import type { CccdQrData } from "@/utils/cccdQr";
import type { CccdScanTarget } from "../cccdScan.utils";
import { CccdScanModal } from "./CccdScanModal";
import type { CccdFormValues } from "./CccdScanPreview";

interface CccdScanButtonProps {
  current: CccdFormValues;
  target: CccdScanTarget;
  onApply: (data: CccdQrData) => void;
}

/** Nút "Quét CCCD" ở đầu form hồ sơ bệnh nhân, mở cửa sổ quét mã QR trên thẻ. */
export function CccdScanButton({ current, target, onApply }: CccdScanButtonProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white hover:bg-teal-50 text-teal-800 border border-teal-300 rounded-lg shadow-xs transition focus-visible:outline-2 focus-visible:outline-teal-600"
      >
        <ScanLine className="w-3.5 h-3.5 text-teal-600" aria-hidden />
        {target.guardianMode
          ? vi
            ? "Quét CCCD giám hộ"
            : "Scan guardian ID"
          : vi
            ? "Quét CCCD"
            : "Scan ID card"}
      </button>
      <CccdScanModal
        open={open}
        current={current}
        target={target}
        onApply={onApply}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
