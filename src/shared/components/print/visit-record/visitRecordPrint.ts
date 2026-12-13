import recCss from "./visit-record.css?inline";

/** The A4 record's page setup, shared by every record print button. */
export const VISIT_RECORD_PRINT = { paper: "A4", css: recCss, margin: "14mm 14mm 16mm" } as const;
