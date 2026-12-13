import { useState, useEffect, type FormEvent } from "react";
import {
  ShieldAlert,
  Save,
  CheckCircle2,
  Sparkles,
  PencilLine,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { nhanQuanHeGiamHo } from "@/utils/guardianRelationship";
import type {
  HoSoKhamResponse,
  SuaHoSoBenhNhanEMRRequest,
} from "@/types/consultation.type";
import type { GioiTinh } from "@/types/common.type";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import type { CccdQrData } from "@/utils/cccdQr";
import { IdentityRequirementBanner } from "./IdentityRequirementBanner";
import { CccdScanButton } from "./CccdScanButton";

interface PatientIdentityCardProps {
  hoSoKham: HoSoKhamResponse;
  onUpdatePatient: (data: SuaHoSoBenhNhanEMRRequest) => Promise<unknown>;
  onMarkVerified: () => Promise<unknown>;
  isUpdating?: boolean;
  isMarkingVerified?: boolean;
}

export function PatientIdentityCard({
  hoSoKham,
  onUpdatePatient,
  onMarkVerified,
  isUpdating = false,
  isMarkingVerified = false,
}: PatientIdentityCardProps) {
  const { lang } = useLanguage();
  const { lichHen, hoSoBenhNhan, cccdGiamHo } = hoSoKham;
  const doiChieu = lichHen.doiChieu;
  const tuoi = hoSoBenhNhan.tuoi;
  // Từ 14 tuổi (hoặc chưa rõ tuổi) bệnh nhân phải có CCCD của chính mình
  const batBuocCccd = tuoi == null || tuoi >= 14;
  // Trẻ dưới 14 tuổi chưa có CCCD, lượt khám có người giám hộ: ghi CCCD người giám hộ thay
  const hienCccdGiamHo =
    !hoSoBenhNhan.cccd && tuoi != null && tuoi < 14 && Boolean(lichHen.nguoiGiamHo);
  // Trẻ dưới 14 mặc định chưa có CCCD: ô CCCD là của người giám hộ; bác sĩ bấm chuyển nếu trẻ có CCCD riêng
  const [treCoCccdRieng, setTreCoCccdRieng] = useState(false);
  const dangNhapChoGiamHo = hienCccdGiamHo && !treCoCccdRieng;
  // Hồ sơ đã có CCCD: ô CCCD chỉ đọc, bác sĩ bấm "Sửa CCCD" mới sửa được, lưu số khác thì phải xác nhận
  const cccdDaLuu = hoSoBenhNhan.cccd || "";
  const [moKhoaCccd, setMoKhoaCccd] = useState(false);
  const [xacNhanDoiCccd, setXacNhanDoiCccd] = useState(false);

  // Form state
  const [formData, setFormData] = useState<SuaHoSoBenhNhanEMRRequest>({
    hoTen: hoSoBenhNhan.hoTen || "",
    ngaySinh: hoSoBenhNhan.ngaySinh || "",
    gioiTinh: (hoSoBenhNhan.gioiTinh as GioiTinh) || "NAM",
    soDienThoai: hoSoBenhNhan.soDienThoai || "",
    cccd: hoSoBenhNhan.cccd || "",
    soBaoHiemYTe: hoSoBenhNhan.soBaoHiemYTe || "",
    diaChi: hoSoBenhNhan.diaChi || "",
    cccdGiamHo: cccdGiamHo || "",
  });

  useEffect(() => {
    setFormData({
      hoTen: hoSoBenhNhan.hoTen || "",
      ngaySinh: hoSoBenhNhan.ngaySinh || "",
      gioiTinh: (hoSoBenhNhan.gioiTinh as GioiTinh) || "NAM",
      soDienThoai: hoSoBenhNhan.soDienThoai || "",
      cccd: hoSoBenhNhan.cccd || "",
      soBaoHiemYTe: hoSoBenhNhan.soBaoHiemYTe || "",
      diaChi: hoSoBenhNhan.diaChi || "",
      cccdGiamHo: cccdGiamHo || "",
    });
    setMoKhoaCccd(false);
  }, [hoSoBenhNhan, cccdGiamHo]);

  // Điền nhanh thông tin người đặt đã nhập vào form sửa
  const handleAutoFillFromBooking = () => {
    setFormData((prev) => ({
      ...prev,
      hoTen: doiChieu?.hoTenDaNhap || prev.hoTen,
      ngaySinh: doiChieu?.ngaySinhDaNhap || prev.ngaySinh,
      gioiTinh: (doiChieu?.gioiTinhDaNhap as GioiTinh) || prev.gioiTinh,
    }));
  };

  // Quét QR trên CCCD: chỉ điền form, chưa lưu. Số khác số đã lưu thì mở khóa để khi lưu vẫn qua bước xác nhận đổi CCCD
  const applyCccdScan = (data: CccdQrData) => {
    // Chế độ giám hộ: chỉ điền CCCD người giám hộ, không bao giờ ghi đè thông tin của trẻ
    if (dangNhapChoGiamHo) {
      setFormData((prev) => ({ ...prev, cccdGiamHo: data.cccd }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      cccd: data.cccd,
      hoTen: data.hoTen,
      ngaySinh: data.ngaySinh,
      gioiTinh: data.gioiTinh,
      diaChi: data.diaChi,
    }));
    if (cccdDaLuu && data.cccd !== cccdDaLuu) setMoKhoaCccd(true);
  };

  const luuHoSo = async () => {
    // CCCD người giám hộ chỉ gửi khi ô đó đang hiện (lịch hẹn không có người giám hộ thì backend trả 400)
    // Đang nhập CCCD người giám hộ thì không gửi CCCD của trẻ, tránh ghi nhầm vào hồ sơ trẻ
    const { cccdGiamHo: cccdGiamHoNhap, cccd, ...thongTin } = formData;
    await onUpdatePatient({
      ...thongTin,
      cccd: dangNhapChoGiamHo ? cccdDaLuu : cccd,
      ...(dangNhapChoGiamHo && cccdGiamHoNhap ? { cccdGiamHo: cccdGiamHoNhap } : {}),
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    // Đổi số CCCD đã lưu: hỏi lại trước khi gửi
    if (cccdDaLuu && moKhoaCccd && formData.cccd !== cccdDaLuu) {
      setXacNhanDoiCccd(true);
      return;
    }
    await luuHoSo();
  };

  const handleConfirmDoiCccd = () => {
    setXacNhanDoiCccd(false);
    // Lỗi (vd 409 số CCCD đã thuộc hồ sơ khác) đã được báo ở onError của mutation; form giữ nguyên số vừa nhập
    void luuHoSo().catch(() => undefined);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-6 mb-6">
      {/* Giấy tờ còn thiếu trước khi hoàn thành khám, yêu cầu gộp hồ sơ đang chờ duyệt */}
      <IdentityRequirementBanner
        dinhDanhConThieu={hoSoKham.dinhDanhConThieu ?? []}
        choGopHoSo={hoSoKham.choGopHoSo}
      />

      {/* Cảnh báo cần đối chiếu giấy tờ */}
      {doiChieu?.canDoiChieu && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-900">
                {lang === "vi"
                  ? "Cảnh báo: Thông tin người đặt nhập KHÁC hồ sơ bệnh nhân!"
                  : "Identity Warning: Booker entry differs from stored profile!"}
              </h3>
              <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                {lang === "vi"
                  ? "Vui lòng đối chiếu giấy tờ tùy thân của bệnh nhân. Nếu hồ sơ sai, hãy cập nhật lại bên dưới rồi bấm 'Đã đối chiếu giấy tờ'."
                  : "Please verify the patient's identity papers. Update the profile below if needed, then confirm identity checked."}
              </p>
              {doiChieu.hoTenDaNhap && (
                <div className="mt-2 text-xs bg-white/70 p-2 rounded border border-amber-200/60 inline-flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    <strong>{lang === "vi" ? "Tên nhập: " : "Entered name: "}</strong>
                    {doiChieu.hoTenDaNhap}
                  </span>
                  {doiChieu.ngaySinhDaNhap && (
                    <span>
                      <strong>{lang === "vi" ? "Ngày sinh: " : "DOB: "}</strong>
                      {doiChieu.ngaySinhDaNhap}
                    </span>
                  )}
                  {doiChieu.gioiTinhDaNhap && (
                    <span>
                      <strong>{lang === "vi" ? "Giới tính: " : "Gender: "}</strong>
                      {doiChieu.gioiTinhDaNhap}
                    </span>
                  )}
                  {doiChieu.hoTenGiamHoDaNhap && (
                    <span>
                      <strong>{lang === "vi" ? "Giám hộ: " : "Guardian: "}</strong>
                      {doiChieu.hoTenGiamHoDaNhap}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleAutoFillFromBooking}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg shadow-xs transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            {lang === "vi"
              ? "Điền theo người đặt nhập"
              : "Fill from booking"}
          </button>
        </div>
      )}

      {/* Form đối chiếu & sửa hồ sơ bệnh nhân */}
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-800">
          {lang === "vi"
            ? "Sửa hồ sơ bệnh nhân (nếu đối chiếu có sai lệch)"
            : "Edit Patient Identity (if discrepant)"}
        </h3>
        <div className="flex items-center gap-2">
          <CccdScanButton
            current={formData}
            target={{
              guardianMode: dangNhapChoGiamHo,
              profile: hoSoBenhNhan,
              guardianName: lichHen.nguoiGiamHo?.hoTen,
            }}
            onApply={applyCccdScan}
          />
          {doiChieu?.canDoiChieu && (
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              {lang === "vi" ? "Cần đối chiếu" : "Check Needed"}
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {lang === "vi" ? "Họ và tên *" : "Full Name *"}
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={formData.hoTen}
              onChange={(e) =>
                setFormData({ ...formData, hoTen: e.target.value })
              }
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-100 focus:border-teal-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {lang === "vi" ? "Ngày sinh *" : "Date of Birth *"}
            </label>
            <input
              type="date"
              required
              value={formData.ngaySinh}
              onChange={(e) =>
                setFormData({ ...formData, ngaySinh: e.target.value })
              }
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-100 focus:border-teal-500 outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {lang === "vi" ? "Giới tính" : "Gender"}
            </label>
            <select
              value={formData.gioiTinh || "NAM"}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  gioiTinh: e.target.value as GioiTinh,
                })
              }
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-100 focus:border-teal-500 outline-none bg-white"
            >
              <option value="NAM">{lang === "vi" ? "Nam" : "Male"}</option>
              <option value="NU">{lang === "vi" ? "Nữ" : "Female"}</option>
              <option value="KHAC">{lang === "vi" ? "Khác" : "Other"}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {lang === "vi" ? "Số điện thoại *" : "Phone *"}
            </label>
            <input
              type="tel"
              required
              pattern="0\d{9}"
              placeholder="0xxxxxxxxx"
              value={formData.soDienThoai}
              onChange={(e) =>
                setFormData({ ...formData, soDienThoai: e.target.value })
              }
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-100 focus:border-teal-500 outline-none"
            />
          </div>

          {dangNhapChoGiamHo ? (
            <div>
              <label className="block text-xs font-semibold text-amber-800 mb-1">
                {lang === "vi" ? "CCCD người giám hộ *" : "Guardian's national ID *"}
                <span className="block font-normal text-[11px] text-slate-500">
                  {lichHen.nguoiGiamHo?.hoTen}
                  {nhanQuanHeGiamHo(lichHen.nguoiGiamHo?.quanHe, lang) &&
                    ` (${nhanQuanHeGiamHo(lichHen.nguoiGiamHo?.quanHe, lang)})`}
                </span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                pattern="[0-9]{12}"
                placeholder={lang === "vi" ? "12 chữ số của người giám hộ" : "Guardian's 12 digits"}
                value={formData.cccdGiamHo || ""}
                onChange={(e) =>
                  setFormData({ ...formData, cccdGiamHo: e.target.value.replace(/\D/g, "") })
                }
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-amber-300 bg-amber-50/40 focus:ring-2 focus:ring-amber-100 focus:border-amber-500 outline-none"
              />
              <button
                type="button"
                onClick={() => setTreCoCccdRieng(true)}
                className="mt-1 text-[11px] font-semibold text-teal-700 hover:underline"
              >
                {lang === "vi" ? "Trẻ đã có CCCD riêng?" : "Child has their own ID?"}
              </button>
            </div>
          ) : (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {hienCccdGiamHo
                ? lang === "vi"
                  ? "CCCD của trẻ"
                  : "Child's national ID"
                : lang === "vi"
                  ? "Số CCCD / Định danh"
                  : "National ID"}
              {batBuocCccd && " *"}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                pattern={moKhoaCccd ? "[0-9]{12}" : undefined}
                required={Boolean(cccdDaLuu) && moKhoaCccd}
                readOnly={Boolean(cccdDaLuu) && !moKhoaCccd}
                aria-label={lang === "vi" ? "Số CCCD" : "National ID"}
                placeholder="12 chữ số..."
                value={formData.cccd || ""}
                onChange={(e) =>
                  setFormData({ ...formData, cccd: e.target.value.replace(/\D/g, "") })
                }
                className="min-w-0 flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-100 focus:border-teal-500 outline-none read-only:bg-slate-50 read-only:text-slate-600"
              />
              {cccdDaLuu && !moKhoaCccd && (
                <button
                  type="button"
                  onClick={() => setMoKhoaCccd(true)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-600"
                >
                  <PencilLine className="h-3 w-3" aria-hidden />
                  {lang === "vi" ? "Sửa CCCD" : "Edit ID"}
                </button>
              )}
              {cccdDaLuu && moKhoaCccd && (
                <button
                  type="button"
                  onClick={() => {
                    setMoKhoaCccd(false);
                    setFormData({ ...formData, cccd: cccdDaLuu });
                  }}
                  className="shrink-0 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-600"
                >
                  {lang === "vi" ? "Hủy sửa" : "Cancel"}
                </button>
              )}
            </div>
            {cccdDaLuu && moKhoaCccd && (
              <p className="mt-1 text-[11px] text-amber-700">
                {lang === "vi"
                  ? "Chỉ sửa khi đã đối chiếu giấy tờ. Số đã thuộc hồ sơ khác sẽ bị từ chối."
                  : "Only change it after checking the ID card. A number that belongs to another record is refused."}
              </p>
            )}
            {hienCccdGiamHo && (
              <button
                type="button"
                onClick={() => {
                  setTreCoCccdRieng(false);
                  setFormData({ ...formData, cccd: "" });
                }}
                className="mt-1 text-[11px] font-semibold text-amber-700 hover:underline"
              >
                {lang === "vi" ? "Trẻ chưa có CCCD — nhập CCCD người giám hộ" : "No ID — enter the guardian's"}
              </button>
            )}
          </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {lang === "vi" ? "Số thẻ BHYT" : "Insurance Card No."}
              {hoSoKham.coBaoHiemYTe && " *"}
            </label>
            <input
              type="text"
              maxLength={15}
              placeholder={lang === "vi" ? "VD: DN4797912345601" : "e.g. DN4797912345601"}
              value={formData.soBaoHiemYTe || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  soBaoHiemYTe: e.target.value.replace(/\s+/g, "").toUpperCase(),
                })
              }
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-100 focus:border-teal-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {lang === "vi" ? "Địa chỉ cư trú" : "Address"}
            </label>
            <input
              type="text"
              maxLength={500}
              value={formData.diaChi || ""}
              onChange={(e) =>
                setFormData({ ...formData, diaChi: e.target.value })
              }
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-100 focus:border-teal-500 outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="submit"
            disabled={isUpdating}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <Save className="w-3.5 h-3.5" />
            {isUpdating
              ? lang === "vi"
                ? "Đang lưu..."
                : "Saving..."
              : lang === "vi"
                ? "Lưu hồ sơ bệnh nhân"
                : "Save Patient"}
          </button>

          {doiChieu?.canDoiChieu && (
            <button
              type="button"
              onClick={() => onMarkVerified()}
              disabled={isMarkingVerified}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm transition"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isMarkingVerified
                ? lang === "vi"
                  ? "Đang ghi nhận..."
                  : "Recording..."
                : lang === "vi"
                  ? "Đã đối chiếu giấy tờ"
                  : "Identity Checked"}
            </button>
          )}
        </div>
      </form>

      <ConfirmDialog
        isOpen={xacNhanDoiCccd}
        variant="primary"
        icon={<PencilLine size={22} />}
        title={lang === "vi" ? "Đổi số CCCD của người bệnh" : "Change the patient's national ID"}
        message={
          lang === "vi"
            ? `Đổi CCCD từ ${cccdDaLuu} sang ${formData.cccd}? Chỉ đổi khi đã đối chiếu giấy tờ tùy thân.`
            : `Change the national ID from ${cccdDaLuu} to ${formData.cccd}? Only do this after checking the ID card.`
        }
        confirmLabel={lang === "vi" ? "Đổi CCCD" : "Change ID"}
        cancelLabel={lang === "vi" ? "Quay lại" : "Go back"}
        isLoading={isUpdating}
        onConfirm={handleConfirmDoiCccd}
        onCancel={() => setXacNhanDoiCccd(false)}
      />
    </div>
  );
}
