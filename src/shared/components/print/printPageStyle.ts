import baseCss from "./print-base.css?inline";

export type PaperSize = "A5" | "A4";

/**
 * The full stylesheet for the print iframe: page setup, then the shared base
 * CSS, then the template's own CSS.
 *
 * `margin: 0` (the default) leaves no room for the browser's URL and date
 * header and footer, so the template supplies its own padding. A multi-page
 * document can pass a real margin instead.
 */
export function buildPageStyle(paper: PaperSize, docCss: string, margin = "0"): string {
  return [
    `@page { size: ${paper} portrait; margin: ${margin}; }`,
    "@media print { html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }",
    baseCss,
    docCss,
  ].join("\n");
}
