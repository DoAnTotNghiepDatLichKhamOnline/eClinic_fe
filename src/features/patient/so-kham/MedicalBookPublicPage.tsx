import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  Search,
  ShieldCheck,
  LogIn,
  Star,
} from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import {
  normalizeMedicalBookCode,
  validateMedicalBookCode,
  validatePhoneLast4,
} from "@/utils/formValidators";
import { FieldError } from "@/utils/passwordMatchValidator";
import { usePatientRecord } from "./hooks/usePatientRecord";
import { RecordSummaryCard } from "@/shared/components/medical/patient-record/RecordSummaryCard";
import { PatientRecordDetails } from "@/shared/components/medical/patient-record/PatientRecordDetails";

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
          <RecordSummaryCard tomTat={summary} />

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
              <PatientRecordDetails record={detail} maLuotKhamChon={maLuotKhamChon} qrUrl={qrUrl} qrError={qrError} />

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
