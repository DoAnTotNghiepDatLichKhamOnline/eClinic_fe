import type { ReactNode } from "react";
import { ShieldCheck, User } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { DateField } from "@/shared/components/ui/DateField";
import type { QuanHeGiamHo } from "@/types/common.type";
import { RELATION_LABELS, SEX_LABELS } from "../../appointmentLabels";
import { ADULT_AGE, REASON_MAX, type BookOnBehalfForm } from "../../hooks/useBookOnBehalfForm";
import { ExistingPatientPicker } from "./ExistingPatientPicker";

const inputClass = (invalid: boolean) =>
  `w-full rounded-lg border px-3 py-1.5 text-xs text-slate-800 focus:outline-none ${
    invalid ? "border-rose-400 focus:border-rose-500" : "border-slate-300 focus:border-teal-500"
  }`;
const labelClass = "block text-xs font-semibold text-slate-700 mb-1";

function Field({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-[11px] text-rose-600 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

/** Step 2 of the counter booking: the patient, a guardian when under 18, and the reason. */
export function BookOnBehalfPatientSection({ form }: { form: BookOnBehalfForm }) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const { fields, errors, setField } = form;
  const invalidProps = (key: keyof typeof errors) => ({
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `book-${key}-error` : undefined,
  });

  return (
    <div className="space-y-3">
      <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
        <User className="w-3.5 h-3.5 text-teal-600" />
        {vi ? "2. Thông tin Bệnh nhân" : "2. Patient Information"}
      </span>

      <ExistingPatientPicker
        selected={form.pickedPatient}
        onPick={form.fillFromProfile}
        onClear={form.clearPickedPatient}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field id="book-hoTen" label={vi ? "Họ và tên bệnh nhân" : "Full Name"} required error={errors.hoTen}>
          <input
            id="book-hoTen"
            type="text"
            value={fields.hoTen}
            onChange={(e) => setField("hoTen", e.target.value)}
            placeholder={vi ? "Nguyễn Văn A" : "John Doe"}
            className={inputClass(Boolean(errors.hoTen))}
            {...invalidProps("hoTen")}
          />
        </Field>

        <Field id="book-soDienThoai" label={vi ? "Số điện thoại liên hệ" : "Phone Number"} required error={errors.soDienThoai}>
          <input
            id="book-soDienThoai"
            type="tel"
            maxLength={10}
            value={fields.soDienThoai}
            onChange={(e) => setField("soDienThoai", e.target.value)}
            placeholder="0912345678"
            className={inputClass(Boolean(errors.soDienThoai))}
            {...invalidProps("soDienThoai")}
          />
        </Field>

        <Field id="book-ngaySinh" label={vi ? "Ngày sinh" : "Date of Birth"} required error={errors.ngaySinh}>
          <DateField
            id="book-ngaySinh"
            value={fields.ngaySinh}
            max={form.today}
            onChange={(date) => setField("ngaySinh", date)}
            invalid={Boolean(errors.ngaySinh)}
            className="w-full"
          />
        </Field>

        <Field id="book-gioiTinh" label={vi ? "Giới tính" : "Gender"} required error={errors.gioiTinh}>
          <div id="book-gioiTinh" role="radiogroup" className="flex items-center gap-4 pt-1.5">
            {(["NAM", "NU", "KHAC"] as const).map((value) => (
              <label key={value} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="gioiTinh"
                  value={value}
                  checked={fields.gioiTinh === value}
                  onChange={() => setField("gioiTinh", value)}
                  className="text-teal-600"
                />
                <span>{vi ? SEX_LABELS[value].vi : SEX_LABELS[value].en}</span>
              </label>
            ))}
          </div>
        </Field>

        <Field id="book-diaChi" label={vi ? "Địa chỉ cư trú" : "Address"} error={errors.diaChi}>
          <input
            id="book-diaChi"
            type="text"
            maxLength={500}
            value={fields.diaChi}
            onChange={(e) => setField("diaChi", e.target.value)}
            placeholder={vi ? "Hà Nội, Việt Nam" : "Address..."}
            className={inputClass(Boolean(errors.diaChi))}
            {...invalidProps("diaChi")}
          />
        </Field>
      </div>

      {form.isMinor && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-3">
          <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            {vi
              ? `Người giám hộ (bệnh nhân dưới ${ADULT_AGE} tuổi vào ngày khám)`
              : `Guardian (the patient is under ${ADULT_AGE} on the exam date)`}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field id="book-giamHoHoTen" label={vi ? "Họ tên người giám hộ" : "Guardian name"} required error={errors.giamHoHoTen}>
              <input
                id="book-giamHoHoTen"
                type="text"
                value={fields.giamHoHoTen}
                onChange={(e) => setField("giamHoHoTen", e.target.value)}
                className={inputClass(Boolean(errors.giamHoHoTen))}
                {...invalidProps("giamHoHoTen")}
              />
            </Field>
            <Field id="book-giamHoQuanHe" label={vi ? "Quan hệ" : "Relationship"} required error={errors.giamHoQuanHe}>
              <select
                id="book-giamHoQuanHe"
                value={fields.giamHoQuanHe}
                onChange={(e) => setField("giamHoQuanHe", e.target.value as QuanHeGiamHo | "")}
                className={`${inputClass(Boolean(errors.giamHoQuanHe))} bg-white`}
                {...invalidProps("giamHoQuanHe")}
              >
                <option value="">{vi ? "-- Chọn --" : "-- Select --"}</option>
                {(Object.keys(RELATION_LABELS) as QuanHeGiamHo[]).map((key) => (
                  <option key={key} value={key}>
                    {vi ? RELATION_LABELS[key].vi : RELATION_LABELS[key].en}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="book-giamHoSoDienThoai" label={vi ? "SĐT người giám hộ" : "Guardian phone"} required error={errors.giamHoSoDienThoai}>
              <input
                id="book-giamHoSoDienThoai"
                type="tel"
                maxLength={10}
                value={fields.giamHoSoDienThoai}
                onChange={(e) => setField("giamHoSoDienThoai", e.target.value)}
                placeholder="0912345678"
                className={inputClass(Boolean(errors.giamHoSoDienThoai))}
                {...invalidProps("giamHoSoDienThoai")}
              />
            </Field>
          </div>
        </div>
      )}

      <Field id="book-lyDoKham" label={vi ? "Lý do khám / Triệu chứng" : "Reason for Visit"} required error={errors.lyDoKham}>
        <textarea
          id="book-lyDoKham"
          rows={2}
          maxLength={REASON_MAX}
          value={fields.lyDoKham}
          onChange={(e) => setField("lyDoKham", e.target.value)}
          placeholder={vi ? "Đau đầu, sốt nhẹ..." : "Symptoms..."}
          className={inputClass(Boolean(errors.lyDoKham))}
          {...invalidProps("lyDoKham")}
        />
        <p className="text-right text-[11px] text-slate-400 tabular-nums">
          {fields.lyDoKham.length}/{REASON_MAX}
        </p>
      </Field>
    </div>
  );
}
