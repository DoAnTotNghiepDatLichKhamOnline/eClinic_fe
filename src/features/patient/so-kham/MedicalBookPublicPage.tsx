import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  Search,
  ShieldCheck,
  User,
  LogIn,
  Star,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { fromHoSoNguoiBenh } from "@/shared/components/print/visit/printVisitData";
import { VisitRecordPrintButton } from "@/shared/components/print/visit-record/VisitRecordPrintButton";
import {
  normalizeMedicalBookCode,
  validateMedicalBookCode,
  validatePhoneLast4,
} from "@/utils/formValidators";
import { FieldError } from "@/utils/passwordMatchValidator";
import { formatFullDate } from "@/utils/dateFormatting";
import { usePatientRecord } from "./hooks/usePatientRecord";
import { RecordVisitList } from "./components/RecordVisitList";

/**
 * Hồ sơ người bệnh dùng chung: /ho-so/:ma (mã người bệnh BN… hoặc token QR hồ sơ)
 * và link sổ khám cũ /so-kham/:maSoKham (mở hồ sơ, chọn sẵn lượt khám đó).
 */
export function MedicalBookPublicPage() {
  const params = useParams();
  // Link chép kèm dấu câu (vd ".../so-kham/abc.") vẫn mở được đúng hồ sơ
  const ma = normalizeMedicalBookCode(params.ma ?? params.maSoKham ?? "");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const vi = lang === "vi";

  const {
    summary,
    detail,
    qrUrl,
    qrError,
    loading,
    error,
    verifying,
    verifyError,
    unlock,
    clearVerifyError,
  } = usePatientRecord(ma, vi);

  const [searchCode, setSearchCode] = useState(ma);
  const [searchCodeError, setSearchCodeError] = useState<string | null>(null);

  // Xác minh 4 số cuối SĐT
  const [last4Digits, setLast4Digits] = useState("");
  const [last4Error, setLast4Error] = useState<string | null>(null);

  const maLuotKhamChon = searchParams.get("luot") || summary?.maLuotKhamChon || null;
  const printVisits = useMemo(() => (detail ? fromHoSoNguoiBenh(detail) : null), [detail]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = validateMedicalBookCode(searchCode, lang);
    setSearchCodeError(err);
    if (err) return;
    navigate(`/ho-so/${normalizeMedicalBookCode(searchCode)}`);
  };

  const handleVerifySubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = validatePhoneLast4(last4Digits, lang);
    setLast4Error(err);
    if (err) return;
    void unlock(last4Digits);
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 text-slate-800">
      <Link
        to="/home"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:text-emerald-950 transition print:hidden"
      >
        <ArrowLeft size={16} />
        {t({ en: "Home", vi: "Trang chủ" })}
      </Link>

      {/* Header Banner */}
      <div className="mb-8 rounded-2xl bg-gradient-to-r from-emerald-800 to-teal-800 p-6 sm:p-8 text-white shadow-lg print:hidden">
        <div className="flex items-center gap-3 text-emerald-200 text-xs font-bold uppercase tracking-wider">
          <ShieldCheck size={18} />
          <span>{vi ? "Cổng Tra Cứu Y Tế Công Khai" : "Public Medical Portal"}</span>
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-white!">
          {vi ? "Hồ Sơ Người Bệnh" : "Patient Record"}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-emerald-100 max-w-xl leading-relaxed">
          {vi
            ? "Tra cứu mọi lượt khám, kết quả khám và đơn thuốc điện tử an toàn với mã người bệnh và xác thực số điện thoại."
            : "Look up every visit, examination result and electronic prescription securely with your patient record code."}
        </p>

        {/* Search bar */}
        <form onSubmit={handleSearchSubmit} className="mt-6 max-w-lg space-y-1.5" noValidate>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchCode}
                onChange={(e) => {
                  setSearchCode(e.target.value);
                  if (searchCodeError) setSearchCodeError(null);
                }}
                onBlur={() => {
                  if (searchCode.trim()) setSearchCodeError(validateMedicalBookCode(searchCode, lang));
                }}
                placeholder={vi ? "Nhập mã người bệnh (Ví dụ: BN7KQ4M9XA)..." : "Enter patient record code (e.g., BN7KQ4M9XA)..."}
                className={`w-full rounded-xl bg-white pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-400 ${searchCodeError ? "border-2 border-rose-400" : ""}`}
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-500 transition"
            >
              {vi ? "Tra cứu" : "Lookup"}
            </button>
          </div>
          <FieldError error={searchCodeError} id="search-code-error" className="text-white" />
        </form>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8">
          <Loader2 size={32} className="animate-spin text-emerald-700" />
          <p className="text-xs font-medium text-slate-500">
            {vi ? "Đang tải hồ sơ người bệnh..." : "Loading patient record..."}
          </p>
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-2">
          <AlertCircle size={32} className="mx-auto text-rose-600" />
          <h2 className="text-base font-bold text-rose-900">
            {summary
              ? vi ? "Không mở được hồ sơ đầy đủ" : "Could not open the full record"
              : vi ? "Không tìm thấy hồ sơ người bệnh" : "Patient Record Not Found"}
          </h2>
          <p className="text-xs text-rose-700">{error}</p>
        </div>
      )}

      {/* Empty prompt when no code entered */}
      {!ma && !loading && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500 space-y-3">
          <FileText size={40} className="mx-auto text-slate-400" />
          <p className="text-sm font-semibold">
            {vi
              ? "Vui lòng nhập mã người bệnh (in trên phiếu khám sau khi khám) vào ô tìm kiếm bên trên để bắt đầu tra cứu."
              : "Please enter the patient record code (printed on the ticket after the exam) in the search bar above."}
          </p>
        </div>
      )}

      {/* Content when summary loaded */}
      {summary && !loading && (
        <div className="space-y-6">
          {/* Summary Card */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-slate-50/80 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {vi ? "Mã người bệnh" : "Patient Record Code"}
                </span>
                <p className="text-lg font-mono font-black text-slate-900">{summary.maNguoiBenh}</p>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 size={13} />
                {summary.soLuotKham > 0
                  ? vi ? "Đã có kết quả khám" : "Results Available"
                  : vi ? "Chưa có lượt khám" : "No visits yet"}
              </span>
            </div>

            <div className="p-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                  <User size={20} />
                </div>
                <div>
                  <span className="text-xs text-slate-500">{vi ? "Người bệnh" : "Patient"}</span>
                  <p className="text-sm font-bold text-slate-900">{summary.hoTenChe}</p>
                  <p className="text-xs text-slate-500">
                    {vi ? "Năm sinh" : "Birth year"}: {summary.namSinh ?? "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                  <ClipboardList size={20} />
                </div>
                <div>
                  <span className="text-xs text-slate-500">{vi ? "Số lượt đã khám" : "Completed visits"}</span>
                  <p className="text-sm font-bold text-slate-900">{summary.soLuotKham}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                  <Calendar size={20} />
                </div>
                <div>
                  <span className="text-xs text-slate-500">{vi ? "Lần khám gần nhất" : "Last visit"}</span>
                  <p className="text-sm font-bold text-slate-900">{formatFullDate(summary.ngayKhamGanNhat, lang)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Verification section to unlock the full record */}
          {!detail ? (
            <div className="rounded-2xl border-2 border-emerald-100 bg-emerald-50/60 p-6 sm:p-8 space-y-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-800 text-white shadow-md">
                <Lock size={24} />
              </div>

              <div className="max-w-md mx-auto space-y-1">
                <h3 className="text-lg font-bold text-slate-900">
                  {vi ? "Xác thực bảo mật để xem hồ sơ đầy đủ" : "Verify Security to View Full Record"}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {vi
                    ? "Để bảo vệ thông tin y tế cá nhân, vui lòng nhập 4 số cuối của một số điện thoại đã dùng khi đặt lịch."
                    : "To protect personal health data, please enter the last 4 digits of a phone number used for a booking."}
                </p>
              </div>

              <form onSubmit={handleVerifySubmit} className="max-w-xs mx-auto space-y-3 pt-2">
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    maxLength={4}
                    value={last4Digits}
                    onChange={(e) => {
                      setLast4Digits(e.target.value.replace(/\D/g, ""));
                      if (last4Error) setLast4Error(null);
                      if (verifyError) clearVerifyError();
                    }}
                    onBlur={() => {
                      if (last4Digits) setLast4Error(validatePhoneLast4(last4Digits, lang));
                    }}
                    placeholder="••••"
                    className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-center text-lg font-mono tracking-widest text-slate-900 focus:border-emerald-600 focus:outline-hidden ${last4Error || verifyError ? "border-rose-400 ring-1 ring-rose-200" : "border-slate-300"}`}
                  />
                </div>
                <FieldError error={last4Error || verifyError} id="last4-error" />

                <button
                  type="submit"
                  disabled={verifying || last4Digits.length !== 4}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-50 transition"
                >
                  {verifying && <Loader2 size={14} className="animate-spin" />}
                  {vi ? "Mở khóa hồ sơ người bệnh" : "Unlock Patient Record"}
                </button>
              </form>
            </div>
          ) : (
            /* Full record view */
            <div className="space-y-6 animate-fade-in">
              {/* Patient Full Details Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <User size={18} className="text-emerald-700" />
                    <h3 className="text-base font-bold text-slate-900">
                      {vi ? "Thông tin người bệnh" : "Patient Information"}
                    </h3>
                  </div>
                  {/* In cả hồ sơ (mọi lượt, mỗi lượt một trang); in riêng từng lượt ở nút In của dòng. */}
                  <VisitRecordPrintButton
                    visits={printVisits}
                    documentTitle={`ho-so-${summary?.maNguoiBenh ?? ma}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50 print:hidden"
                    iconClassName="h-3.5 w-3.5"
                    label={vi ? "In toàn bộ hồ sơ" : "Print full record"}
                    title={vi ? `In ${detail.luotKham.length} lượt khám` : `Print ${detail.luotKham.length} visits`}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                  <div>
                    <span className="text-slate-500">{vi ? "Mã người bệnh" : "Patient Record Code"}</span>
                    <p className="text-sm font-mono font-bold text-slate-900 mt-0.5">{detail.tomTat.maNguoiBenh}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">{vi ? "Họ và tên" : "Full Name"}</span>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">{detail.benhNhan.hoTen}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">{vi ? "Ngày sinh / Giới tính" : "Birth Date / Gender"}</span>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">
                      {formatFullDate(detail.benhNhan.ngaySinh, lang)}
                      {detail.benhNhan.gioiTinh ? ` (${detail.benhNhan.gioiTinh})` : ""}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">{vi ? "Số CCCD" : "National ID"}</span>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">{detail.benhNhan.cccdChe || "—"}</p>
                  </div>
                </div>
              </div>

              <RecordVisitList
                key={ma}
                luotKham={detail.luotKham}
                maLuotKhamChon={maLuotKhamChon}
                printVisits={printVisits}
                vi={vi}
              />

              {/* QR Code and Actions footer */}
              {qrUrl && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img src={qrUrl} alt="QR hồ sơ người bệnh" className="h-20 w-20 rounded-lg border border-slate-200 p-1" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {vi ? "Mã QR hồ sơ người bệnh" : "Patient Record QR Code"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {vi ? "Quét để mở nhanh hồ sơ người bệnh" : "Scan to quickly open this patient record"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <a
                      href={qrUrl}
                      download={`ho-so-${summary.maNguoiBenh}.png`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      <Download size={14} />
                      {vi ? "Tải ảnh QR" : "Download QR"}
                    </a>
                  </div>
                </div>
              )}
              {qrError && (
                <p role="alert" className="text-sm text-rose-700">
                  {qrError}
                </p>
              )}

              {/* Guest Account Sync CTA Banner */}
              {!summary.laChuHoSo && (
                <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 via-emerald-50/60 to-white p-6 shadow-sm print:hidden">
                  <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-bold text-teal-950 flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-white text-xs">✓</span>
                        {vi ? "Đồng bộ hồ sơ & Đánh giá Bác sĩ" : "Sync Patient Record & Review Doctor"}
                      </h3>
                      <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
                        {vi
                          ? "Quý khách đang xem hồ sơ với tư cách Khách. Đăng ký hoặc Đăng nhập tài khoản đã liên kết hồ sơ để mở hồ sơ không cần nhập số điện thoại, quản lý tập trung toàn bộ lịch sử khám và gửi đánh giá, nhận xét chất lượng phục vụ cho Bác sĩ."
                          : "You are viewing this record as a Guest. Sign in or register with an account linked to this record to open it without phone digits, centrally manage past consultations, and submit a doctor review."}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        to="/login"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition"
                      >
                        <LogIn size={14} />
                        {vi ? "Đăng nhập" : "Sign In"}
                      </Link>
                      <Link
                        to="/register"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-800 transition"
                      >
                        <Star size={14} className="fill-amber-300 text-amber-200" />
                        {vi ? "Đăng ký để đồng bộ & Đánh giá" : "Register to Sync & Review"}
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}

export default MedicalBookPublicPage;
