import { useState } from "react";
import { notifyAuth } from "@/utils/authNotification";

export type FailFn = (cause: unknown, customTitle?: string) => void;
export type NotifySuccessFn = (msg: string, title?: string) => void;

/** The doctor panel's inline error/success line, mirrored in a toast. */
export function useDoctorPanelFeedback(vi: boolean) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fail: FailFn = (cause, customTitle) => {
    const errorMsg =
      (cause as { response?: { data?: { thongDiep?: string } } }).response?.data
        ?.thongDiep ??
      (cause instanceof Error
        ? cause.message
        : vi
          ? "Thao tác thất bại."
          : "The operation failed.");
    setError(errorMsg);
    setMessage("");
    notifyAuth("error", customTitle || (vi ? "Thất bại" : "Failed"), errorMsg);
  };

  const notifySuccess: NotifySuccessFn = (msg, title) => {
    setMessage(msg);
    setError("");
    notifyAuth("success", title || (vi ? "Thành công" : "Success"), msg);
  };

  return { error, message, fail, notifySuccess };
}
