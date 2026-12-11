import { queryOptions, useQuery } from "@tanstack/react-query";
import { clinicService, doctorService } from "@/services/catalog";

/** Key + fn of the light doctor list, shared by `useAdminDoctorOptions` and the admin prefetch. */
export const adminDoctorOptionsQueryOptions = () =>
  queryOptions({
    queryKey: ["catalog", "admin-doctors", "options"],
    queryFn: () => doctorService.getLuaChonBacSiQuanTri(),
  });

/** Key + fn of the light room list, shared by `useAdminClinicOptions` and the admin prefetch. */
export const adminClinicOptionsQueryOptions = () =>
  queryOptions({
    queryKey: ["catalog", "admin-clinics", "options"],
    queryFn: () => clinicService.getLuaChonPhongKhamQuanTri(),
  });

/**
 * Every doctor (inactive included) by name, light fields only, for admin dropdowns. One cache
 * entry shared by the schedule, appointments and visit-history tabs. The key sits under
 * `["catalog","admin-doctors"]`, which the doctor add / edit / work-status hooks invalidate.
 */
export function useAdminDoctorOptions() {
  return useQuery(adminDoctorOptionsQueryOptions());
}

/**
 * Every room (inactive included) by name, light fields only, for admin dropdowns. The key sits
 * under `CATALOG_QUERY_KEYS.adminClinics`, so room writes in the catalog section refresh it.
 */
export function useAdminClinicOptions() {
  return useQuery(adminClinicOptionsQueryOptions());
}
