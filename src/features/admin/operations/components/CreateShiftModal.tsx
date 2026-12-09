import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, CalendarPlus } from "lucide-react";
import { Modal } from "@/shared/components/ui/Modal";
import { useLanguage } from "@/shared/context/LanguageContext";
import { adminBookingService as bookingService } from "@/services/booking";
import { formatFullDate, toDateKey } from "@/utils/dateFormatting";
import type { KetQuaTaoCaResponse, TaoCaRequest } from "@/types/booking.type";
import type {
  BacSiQuanTriResponse,
  PhongKhamQuanTriResponse,
} from "@/types/catalog.type";

interface CreateShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (summary: string) => Promise<void> | void;
  doctors: BacSiQuanTriResponse[];
  clinics: PhongKhamQuanTriResponse[];
  minDate: string;
  maxDate: string;
}

const SKIPPED_SHOWN = 3;

/** "Đã tạo N ca làm việc." kèm tối đa 3 ngày bị bỏ qua và lý do. */
function buildCreateSummary(result: KetQuaTaoCaResponse, vi: boolean): string {
  const created = result.daTao.length;
  const skipped = result.boQua;
  let text = vi
    ? `Đã tạo ${created} ca làm việc.`
    : `Created ${created} shift(s).`;
  if (skipped.length > 0) {
    const shown = skipped
      .slice(0, SKIPPED_SHOWN)
      .map((b) => `${formatFullDate(b.ngay, vi ? "vi" : "en")} (${b.lyDo})`)
      .join("; ");
    const more = skipped.length - SKIPPED_SHOWN;
    text += vi
      ? ` Bỏ qua ${skipped.length} ngày: ${shown}`
      : ` Skipped ${skipped.length} day(s): ${shown}`;
    if (more > 0) text += vi ? ` và ${more} ngày khác` : ` and ${more} more`;
    text += ".";
  }
  return text;
}

function addDays(dateKey: string, days: number) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function nowTimeKey() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

/** Some rooms store the floor as "Tầng 1", others as "1": never print "Tầng Tầng 1". */
function floorLabel(tang: string, vi: boolean) {
  if (/^(tầng|floor)\b/i.test(tang.trim())) return tang.trim();
  return `${vi ? "Tầng" : "Floor"} ${tang}`;
}

export function CreateShiftModal({
  isOpen,
  onClose,
  onSuccess,
  doctors,
  clinics,
  minDate,
  maxDate,
}: CreateShiftModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [idBacSi, setIdBacSi] = useState("");
  const [idPhongKham, setIdPhongKham] = useState("");

  const configQuery = useQuery({
    queryKey: ["booking", "admin-config"],
    queryFn: bookingService.getCauHinhDatLich,
    enabled: isOpen,
    staleTime: 5 * 60_000,
  });
  const horizonDays = configQuery.data?.duLieu?.soNgayXepTruocToiDa;
  const horizonDate = (() => {
    if (horizonDays == null) return maxDate;
    const date = new Date();
    date.setDate(date.getDate() + horizonDays);
    return toDateKey(date);
  })();

  // Backend chỉ nhận bác sĩ đang công tác có tài khoản đã kích hoạt
  const activeDoctors = doctors.filter(
    (doc) =>
      doc.trangThai === "DANG_CONG_TAC" &&
      doc.trangThaiTaiKhoan === "DA_KICH_HOAT",
  );
  const activeClinics = clinics.filter((c) => c.trangThai === "HOAT_DONG");

  const selectedDoctor = activeDoctors.find((d) => String(d.id) === idBacSi);
  const selectedClinic = activeClinics.find(
    (c) => String(c.id) === idPhongKham,
  );
  // Mỗi danh sách chỉ lọc theo chuyên khoa của ô còn lại
  const doctorOptions = selectedClinic
    ? activeDoctors.filter((d) => d.idChuyenKhoa === selectedClinic.idChuyenKhoa)
    : activeDoctors;
  const clinicOptions = selectedDoctor
    ? activeClinics.filter((c) => c.idChuyenKhoa === selectedDoctor.idChuyenKhoa)
    : activeClinics;

  const handleDoctorChange = (value: string) => {
    setIdBacSi(value);
    const doctor = activeDoctors.find((d) => String(d.id) === value);
    if (doctor && selectedClinic?.idChuyenKhoa !== doctor.idChuyenKhoa) {
      setIdPhongKham("");
    }
  };

  const handleClinicChange = (value: string) => {
    setIdPhongKham(value);
    const clinic = activeClinics.find((c) => String(c.id) === value);
    if (clinic && selectedDoctor?.idChuyenKhoa !== clinic.idChuyenKhoa) {
      setIdBacSi("");
    }
  };

  const handleClose = () => {
    setIdBacSi("");
    setIdPhongKham("");
    setFormError("");
    onClose();
  };

  const filteredHint = (tenChuyenKhoa: string) => (
    <span className="text-[11px] font-normal text-slate-500">
      {vi
        ? `Lọc theo chuyên khoa ${tenChuyenKhoa}`
        : `Filtered to ${tenChuyenKhoa}`}
    </span>
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    const form = event.currentTarget;
    const values = new FormData(form);

    const weekDays = values.getAll("repeatDay").map(Number);
    const idBacSi = Number(values.get("idBacSi"));
    const idPhongKham = Number(values.get("idPhongKham"));
    const ngay = String(values.get("ngay") || "");
    const gioBatDau = String(values.get("gioBatDau") || "");
    const gioKetThuc = String(values.get("gioKetThuc") || "");
    const soLuotToiDaMoiGio = Number(values.get("soLuotToiDaMoiGio"));
    const thoiLuongLuotPhut = Number(values.get("thoiLuongLuotPhut"));
    const denNgay = String(values.get("denNgay") || "");

    if (!idBacSi || !idPhongKham || !ngay || !gioBatDau || !gioKetThuc) {
      setFormError(
        vi
          ? "Vui lòng điền đầy đủ các thông tin bắt buộc."
          : "Please fill in all required fields.",
      );
      return;
    }

    if (gioKetThuc <= gioBatDau) {
      setFormError(
        vi
          ? "Giờ kết thúc phải sau giờ bắt đầu."
          : "End time must be after start time.",
      );
      return;
    }

    if (ngay === minDate && gioBatDau <= nowTimeKey()) {
      setFormError(
        vi
          ? `Ca hôm nay phải bắt đầu sau ${nowTimeKey()}. Chọn giờ muộn hơn hoặc một ngày khác.`
          : `A shift today must start after ${nowTimeKey()}. Pick a later time or another day.`,
      );
      return;
    }

    if (denNgay && denNgay < ngay) {
      setFormError(
        vi
          ? "Ngày kết thúc lặp lại phải từ ngày làm việc trở đi."
          : "Repeat-until date must be on or after the shift date.",
      );
      return;
    }

    const request: TaoCaRequest = {
      idBacSi,
      idPhongKham,
      ngay,
      gioBatDau,
      gioKetThuc,
      soLuotToiDaMoiGio,
      thoiLuongLuotPhut,
      ...(weekDays.length
        ? {
            lapLai: {
              cacThu: weekDays,
              ...(denNgay ? { denNgay } : {}),
            },
          }
        : {}),
    };

    try {
      setIsSubmitting(true);
      const result = await bookingService.taoCaLamViec(request);
      if (!result.thanhCong) {
        throw new Error(
          result.thongDiep ||
            (vi ? "Không thể xếp ca làm việc." : "Failed to create shift."),
        );
      }

      const summary = result.duLieu
        ? buildCreateSummary(result.duLieu, vi)
        : result.thongDiep ||
          (vi ? "Xếp ca thành công." : "Shift created successfully.");
      await onSuccess(summary);
      form.reset();
      handleClose();
    } catch (cause: any) {
      const msg =
        cause?.response?.data?.thongDiep ||
        (cause instanceof Error
          ? cause.message
          : vi
            ? "Thao tác thất bại."
            : "The operation failed.");
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={
        <div className="flex items-center gap-2 text-slate-800 font-bold ">
          <CalendarPlus size={20} className="text-teal-700" />
          <span>{vi ? "Xếp ca làm việc mới" : "Schedule New Shift"}</span>
        </div>
      }
      description={
        vi
          ? "Phân công bác sĩ, phòng khám và thiết lập khung giờ làm việc."
          : "Assign doctor, room, and configure work schedule hours."
      }
      maxWidth="lg"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-4 pt-2">
        {formError && (
          <div
            role="alert"
            className="p-3 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
          >
            {formError}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            <span>
              {vi ? "Bác sĩ phụ trách" : "Doctor"}{" "}
              <span className="text-rose-500">*</span>
            </span>
            <select
              name="idBacSi"
              required
              value={idBacSi}
              onChange={(e) => handleDoctorChange(e.target.value)}
              className="w-full px-3 py-2 text-sm"
            >
              <option value="">
                {vi ? "-- Chọn bác sĩ --" : "-- Select doctor --"}
              </option>
              {doctorOptions.map((doc) => (
                <option value={doc.id} key={doc.id}>
                  {doc.hoTen} · {doc.tenChuyenKhoa}
                </option>
              ))}
            </select>
            {selectedClinic && filteredHint(selectedClinic.tenChuyenKhoa)}
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            <span>
              {vi ? "Phòng khám" : "Clinic Room"}{" "}
              <span className="text-rose-500">*</span>
            </span>
            <select
              name="idPhongKham"
              required
              value={idPhongKham}
              onChange={(e) => handleClinicChange(e.target.value)}
              className="w-full px-3 py-2 text-sm"
            >
              <option value="">
                {vi ? "-- Chọn phòng khám --" : "-- Select clinic --"}
              </option>
              {clinicOptions.map((c) => (
                <option value={c.id} key={c.id}>
                  {`${c.tenPhong}${c.tang ? ` (${floorLabel(c.tang, vi)})` : ""} · ${c.tenChuyenKhoa}`}
                </option>
              ))}
            </select>
            {selectedDoctor &&
              (clinicOptions.length > 0 ? (
                filteredHint(selectedDoctor.tenChuyenKhoa)
              ) : (
                <span className="text-[11px] font-normal text-rose-600">
                  {vi
                    ? `Chuyên khoa ${selectedDoctor.tenChuyenKhoa} chưa có phòng khám đang hoạt động.`
                    : `No active room in ${selectedDoctor.tenChuyenKhoa}.`}
                </span>
              ))}
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            <span>
              {vi ? "Ngày làm việc" : "Date"}{" "}
              <span className="text-rose-500">*</span>
            </span>
            <input
              name="ngay"
              type="date"
              required
              min={minDate}
              max={horizonDate}
              defaultValue={addDays(minDate, 1)}
              className="w-full px-3 py-2 text-sm"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            <span>
              {vi ? "Giờ bắt đầu" : "Start Time"}{" "}
              <span className="text-rose-500">*</span>
            </span>
            <input
              name="gioBatDau"
              type="time"
              required
              defaultValue="08:00"
              className="w-full px-3 py-2 text-sm"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            <span>
              {vi ? "Giờ kết thúc" : "End Time"}{" "}
              <span className="text-rose-500">*</span>
            </span>
            <input
              name="gioKetThuc"
              type="time"
              required
              defaultValue="12:00"
              className="w-full px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            <span>{vi ? "Số lượt tối đa / giờ" : "Max patients / hour"}</span>
            <input
              name="soLuotToiDaMoiGio"
              type="number"
              min={1}
              max={60}
              defaultValue={6}
              required
              className="w-full px-3 py-2 text-sm"
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            <span>
              {vi ? "Thời lượng mỗi lượt (phút)" : "Slot duration (mins)"}
            </span>
            <input
              name="thoiLuongLuotPhut"
              type="number"
              min={5}
              max={120}
              defaultValue={10}
              required
              className="w-full px-3 py-2 text-sm"
            />
          </label>
        </div>

        <fieldset className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <legend className="px-2 text-xs font-bold text-slate-700">
            {vi
              ? "Tùy chọn lặp lại ca theo tuần (không bắt buộc)"
              : "Weekly recurrence (optional)"}
          </legend>
          <div className="flex flex-wrap gap-3 py-1 text-xs">
            {/* Thứ theo ISO như backend: 1 = thứ Hai … 7 = Chủ nhật */}
            {[
              { day: 1, vi: "Thứ 2", en: "Mon" },
              { day: 2, vi: "Thứ 3", en: "Tue" },
              { day: 3, vi: "Thứ 4", en: "Wed" },
              { day: 4, vi: "Thứ 5", en: "Thu" },
              { day: 5, vi: "Thứ 6", en: "Fri" },
              { day: 6, vi: "Thứ 7", en: "Sat" },
              { day: 7, vi: "Chủ nhật", en: "Sun" },
            ].map(({ day, vi: viText, en: enText }) => (
              <label
                key={day}
                className="inline-flex items-center gap-1.5 cursor-pointer"
              >
                <input
                  type="checkbox"
                  name="repeatDay"
                  value={day}
                  className="rounded text-emerald-600"
                />
                <span>{vi ? viText : enText}</span>
              </label>
            ))}
          </div>

          <label className="mt-2.5 grid gap-1 text-xs font-semibold text-slate-700">
            <span>{vi ? "Lặp lại đến ngày" : "Repeat until"}</span>
            <input
              name="denNgay"
              type="date"
              min={minDate}
              max={horizonDate}
              className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800 bg-white focus:border-emerald-600 focus:outline-none"
            />
            <span className="text-[11px] font-normal text-slate-500">
              {vi
                ? `Để trống = lặp đến hết khung xếp lịch (${formatFullDate(horizonDate, "vi")})`
                : `Leave blank to repeat to the end of the scheduling window (${formatFullDate(horizonDate, "en")})`}
            </span>
          </label>
        </fieldset>

        <div className="mt-2 flex flex-col-reverse gap-2 *:min-h-11 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:gap-3 sm:*:min-h-0 border-t border-slate-100 pt-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            {vi ? "Hủy" : "Cancel"}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>{vi ? "Đang xếp ca..." : "Scheduling..."}</span>
              </>
            ) : (
              <span>{vi ? "Lưu ca làm việc" : "Save Shift"}</span>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
