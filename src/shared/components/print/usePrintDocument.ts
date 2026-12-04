import { useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { useLanguage } from "@/shared/context/LanguageContext";
import { notifyAuth } from "@/utils/authNotification";
import { buildPageStyle, type PaperSize } from "./printPageStyle";
import { waitForPrintAssets } from "./waitForPrintAssets";

interface UsePrintDocumentOptions {
  paper: PaperSize;
  /** The template's own CSS, imported with `?inline`. */
  css: string;
  documentTitle: string | (() => string);
  /** `@page` margin; defaults to 0 so the template pads itself. */
  margin?: string;
}

/**
 * Prints one template in an isolated iframe: none of the app's CSS is copied,
 * the template is styled only by `pageStyle`. Waits for images and fonts first.
 * Put `contentRef` on the template root, and call `print()` with no argument.
 */
export function usePrintDocument({ paper, css, documentTitle, margin }: UsePrintDocumentOptions) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const contentRef = useRef<HTMLDivElement>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const pageStyle = useMemo(() => buildPageStyle(paper, css, margin), [paper, css, margin]);

  const handlePrint = useReactToPrint({
    contentRef,
    documentTitle,
    pageStyle,
    ignoreGlobalStyles: true,
    onBeforePrint: async () => {
      setIsPrinting(true);
      await waitForPrintAssets(contentRef.current);
    },
    onAfterPrint: () => setIsPrinting(false),
    onPrintError: () => {
      setIsPrinting(false);
      notifyAuth(
        "error",
        vi ? "Không in được" : "Print failed",
        vi
          ? "Không tải được mã QR hoặc nội dung phiếu. Vui lòng thử lại."
          : "The QR code or document content did not load. Please try again.",
      );
    },
  });

  return { contentRef, print: () => void handlePrint(), isPrinting };
}
