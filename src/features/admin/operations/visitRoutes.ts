/** Full-page visit detail under Patient Management (DOANTOTNGH-32 Phase 3). */
export const visitDetailPath = (patientId: number, visitId: number) =>
  `/admin/patients/${patientId}/visits/${visitId}`;

/** Where Back goes when the visit page was opened without in-app history (shared link, new tab). */
export const patientHistoryPath = (patientId: number) =>
  `/admin/patients?patient=${patientId}&ptab=history`;

/** Router state every in-app link to the visit page passes, so Back can return in one step. */
export type VisitNavState = { from: string };

/** URL params owned by the Patients tab; switching to Appointments drops them. */
export const PATIENTS_TAB_PARAMS = [
  "pq",
  "patient",
  "ptab",
  "vdoctor",
  "vspecialty",
  "vfrom",
  "vto",
  "vpage",
] as const;

/** Visit-list filter params, cleared when the patient modal closes or its filters reset. */
export const VISIT_FILTER_PARAMS = [
  "vdoctor",
  "vspecialty",
  "vfrom",
  "vto",
  "vpage",
] as const;
