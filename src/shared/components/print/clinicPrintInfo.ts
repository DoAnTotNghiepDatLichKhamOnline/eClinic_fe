export const CLINIC_INFO_PLACEHOLDER = "TODO_CLINIC_INFO";

// TODO(clinic-info): the clinic's address and phone are placeholders until the
// real values are filled in. Until then every print template prints only the
// clinic name (clinicInfoValue returns null for a placeholder). The TT 26/2025
// prescription header (Phase 5) needs both, so fill them in before go-live.
export const CLINIC_PRINT_INFO = {
  name: { vi: "Phòng khám eClinic", en: "eClinic Clinic" },
  address: CLINIC_INFO_PLACEHOLDER,
  phone: CLINIC_INFO_PLACEHOLDER,
};

/** The value to print, or null when it is empty or still a placeholder. */
export function clinicInfoValue(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" || trimmed === CLINIC_INFO_PLACEHOLDER ? null : trimmed;
}
