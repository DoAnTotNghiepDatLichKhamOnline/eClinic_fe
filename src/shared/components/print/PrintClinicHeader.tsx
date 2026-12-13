import { CLINIC_PRINT_INFO, clinicInfoValue } from "./clinicPrintInfo";

/** Clinic name, then address and phone only once they hold real values. */
export function PrintClinicHeader({ vi }: { vi: boolean }) {
  const address = clinicInfoValue(CLINIC_PRINT_INFO.address);
  const phone = clinicInfoValue(CLINIC_PRINT_INFO.phone);

  return (
    <div className="pd-header">
      <p className="pd-clinic-name">{vi ? CLINIC_PRINT_INFO.name.vi : CLINIC_PRINT_INFO.name.en}</p>
      {address && (
        <p className="pd-clinic-meta">
          {vi ? "Địa chỉ" : "Address"}: {address}
        </p>
      )}
      {phone && (
        <p className="pd-clinic-meta">
          {vi ? "Điện thoại" : "Phone"}: {phone}
        </p>
      )}
      <hr className="pd-rule" />
    </div>
  );
}
