import type { ApiResponse } from "@/types/common.type";

/**
 * Extracts a readable error message from API failure or general Error causes.
 * Handles Axios responses with standard backend ApiResponse envelope (thongDiep / message).
 */
export function getApiErrorMessage(
  cause: unknown,
  fallbackMessage: string = "Thao tác thất bại."
): string {
  if (!cause) return fallbackMessage;

  const axiosError = cause as {
    response?: {
      data?: ApiResponse<unknown> | { thongDiep?: string; message?: string };
    };
    message?: string;
  };

  const responseMessage =
    axiosError.response?.data?.thongDiep ||
    (axiosError.response?.data as { message?: string })?.message;

  if (responseMessage && typeof responseMessage === "string" && responseMessage.trim().length > 0) {
    return responseMessage;
  }

  if (cause instanceof Error && cause.message) {
    return cause.message;
  }

  if (axiosError.message && typeof axiosError.message === "string") {
    return axiosError.message;
  }

  return fallbackMessage;
}


/**
 * True when the backend refused a save because the record changed since it was loaded
 * (409 `DU_LIEU_DA_THAY_DOI`: a stale version, or a row lock that timed out).
 */
export function isVersionConflict(cause: unknown): boolean {
  const data = (cause as { response?: { data?: ApiResponse<unknown> } } | null)?.response?.data;
  return data?.maLoi === "DU_LIEU_DA_THAY_DOI";
}

/** One entry of the backend's validation list: `chiTiet: [{ truong, thongDiep }]`. */
export interface ApiFieldError {
  /** Backend field path, nested with dots: "benhNhan.hoTen", "nguoiGiamHo.soDienThoai". */
  truong: string;
  thongDiep: string;
}

/** The `chiTiet` list of a failed request (validation errors), or [] when there is none. */
export function getApiFieldErrors(cause: unknown): ApiFieldError[] {
  const list = (cause as { response?: { data?: ApiResponse<unknown> } } | null)
    ?.response?.data?.chiTiet;
  if (!Array.isArray(list)) return [];
  return list.filter(
    (item): item is ApiFieldError =>
      Boolean(item) && typeof item.thongDiep === "string" && item.thongDiep.trim().length > 0,
  );
}

/**
 * Splits the backend's field errors between the form's own fields and the rest.
 * `fieldMap` maps a backend path ("benhNhan.hoTen") to a form field key ("hoTen"); the first message per
 * field wins. Entries with no mapping come back in `unmapped`, for the form to list under its error banner.
 */
export function mapApiFieldErrors<K extends string>(
  cause: unknown,
  fieldMap: Readonly<Record<string, K>>,
): { fieldErrors: Partial<Record<K, string>>; unmapped: ApiFieldError[] } {
  const fieldErrors: Partial<Record<K, string>> = {};
  const unmapped: ApiFieldError[] = [];
  for (const item of getApiFieldErrors(cause)) {
    const key = fieldMap[item.truong];
    if (key === undefined) unmapped.push(item);
    else fieldErrors[key] ??= item.thongDiep;
  }
  return { fieldErrors, unmapped };
}
