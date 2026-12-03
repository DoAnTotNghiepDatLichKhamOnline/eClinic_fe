import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminBookingService as bookingService } from "@/services/booking";
import { useLanguage } from "@/shared/context/LanguageContext";
import { notifyAuth } from "@/utils/authNotification";
import { formatDateTime, formatFullDate } from "@/utils/dateFormatting";
import type { HoSoTrongYeuCauGop } from "@/types/booking.type";
import styles from "../../AdminDashboardPage.module.css";

/** Hàng chờ duyệt gộp 2 hồ sơ trùng CCCD thuộc 2 tài khoản khác nhau. */
export function MergeRequestsQueue() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const client = useQueryClient();
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const mergeQuery = useQuery({
    queryKey: ["booking", "admin-patient-merge"],
    queryFn: () =>
      bookingService.getYeuCauGopHoSoQuanTri({ trang: 0, kichThuoc: 100 }),
  });
  const requests = mergeQuery.data?.duLieu?.noiDung ?? [];

  const handle = async (id: number, approve: boolean) => {
    setBusyId(id);
    try {
      const response = approve
        ? await bookingService.duyetGopHoSo(id)
        : await bookingService.tuChoiGopHoSo(id, { lyDo: rejectReason.trim() });
      if (!response.thanhCong) throw new Error(response.thongDiep);
      notifyAuth("success", vi ? "Thành công" : "Success", response.thongDiep);
      setRejectingId(null);
      setRejectReason("");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["booking", "admin-patient-merge"] }),
        client.invalidateQueries({ queryKey: ["booking", "admin-patients"] }),
      ]);
    } catch (cause) {
      const errorMsg =
        (cause as { response?: { data?: { thongDiep?: string } } }).response
          ?.data?.thongDiep ??
        (cause instanceof Error
          ? cause.message
          : vi
            ? "Thao tác thất bại."
            : "The operation failed.");
      notifyAuth("error", vi ? "Thao tác thất bại" : "Operation failed", errorMsg);
    } finally {
      setBusyId(null);
    }
  };

  const renderProfile = (
    label: string,
    hoSo: HoSoTrongYeuCauGop | null,
  ) => (
    <div className="min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
      <p className="mb-1 font-semibold text-slate-500">{label}</p>
      {hoSo ? (
        <>
          <p>
            <strong>{hoSo.hoTen}</strong>{" "}
            <span className="font-mono text-slate-500">{hoSo.maNguoiBenh}</span>
          </p>
          <p className="text-slate-600">
            {formatFullDate(hoSo.ngaySinh, lang)} · {hoSo.soDienThoai} ·{" "}
            {hoSo.soLichHen} {vi ? "lịch hẹn" : "appointments"}
          </p>
          <p className="text-slate-600">
            {vi ? "Tài khoản" : "Account"}:{" "}
            {hoSo.taiKhoan
              ? hoSo.taiKhoan.email || hoSo.taiKhoan.soDienThoai
              : "—"}
          </p>
        </>
      ) : (
        <p className="text-slate-500">{vi ? "(Hồ sơ không còn)" : "(Record no longer exists)"}</p>
      )}
    </div>
  );

  return (
    <>
      <h3 className="mb-2 mt-5 font-semibold">
        {vi ? "Yêu cầu gộp hồ sơ chờ duyệt" : "Record merges pending approval"}
      </h3>
      {requests.length === 0 && !mergeQuery.isLoading && (
        <p className="mb-3 text-xs text-slate-500">
          {vi ? "Không có yêu cầu nào." : "No pending requests."}
        </p>
      )}
      {requests.map((item) => (
        <article
          className="mb-3 border-b border-slate-200 py-3"
          key={item.id}
        >
          <p className="mb-2 text-xs text-slate-600">
            {vi ? "CCCD" : "National ID"} <span className="font-mono">{item.cccd}</span> ·{" "}
            {item.loaiNguoiYeuCau === "BAC_SI"
              ? vi
                ? "Bác sĩ"
                : "Doctor"
              : item.loaiNguoiYeuCau === "TAI_KHOAN"
                ? vi
                  ? "Bệnh nhân tự nhập (chưa kiểm chứng)"
                  : "Typed by the patient (unverified)"
                : vi
                  ? "Quản trị viên"
                  : "Administrator"}{" "}
            {item.hoTenNguoiYeuCau ?? ""} · {formatDateTime(item.ngayTao, lang)}
          </p>
          <div className="flex flex-wrap gap-3">
            {renderProfile(
              vi ? "Hồ sơ giữ (đang có CCCD, giữ tài khoản)" : "Kept record (holds the ID, keeps its account)",
              item.hoSoGiu,
            )}
            {renderProfile(
              vi ? "Hồ sơ bị gộp (tài khoản sẽ không còn hồ sơ)" : "Merged record (its account will have no record)",
              item.hoSoBiGop,
            )}
          </div>
          {rejectingId === item.id ? (
            <div className="mt-3">
              <textarea
                rows={2}
                maxLength={500}
                className="mb-2 w-full rounded border p-2 text-xs"
                placeholder={vi ? "Lý do từ chối (không bắt buộc)" : "Reason (optional)"}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setRejectingId(null)}
                >
                  {vi ? "Hủy" : "Cancel"}
                </button>
                <button
                  type="button"
                  className={styles.actionBtnDanger}
                  disabled={busyId === item.id}
                  onClick={() => void handle(item.id, false)}
                >
                  {vi ? "Xác nhận từ chối" : "Confirm rejection"}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex justify-end gap-2">
              <button
                className={styles.actionBtn}
                type="button"
                disabled={busyId === item.id}
                onClick={() => void handle(item.id, true)}
              >
                {vi ? "Duyệt gộp" : "Approve merge"}
              </button>
              <button
                className={styles.actionBtnDanger}
                type="button"
                disabled={busyId === item.id}
                onClick={() => {
                  setRejectingId(item.id);
                  setRejectReason("");
                }}
              >
                {vi ? "Từ chối" : "Reject"}
              </button>
            </div>
          )}
        </article>
      ))}
    </>
  );
}
