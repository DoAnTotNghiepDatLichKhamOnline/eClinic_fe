import type { GioiTinh, QuanHeGiamHo } from "@/types/common.type";
import type { HoSoNguoiBenhResponse } from "@/types/booking.type";
import type {
  ExamResultRecordData,
  HoSoKhamResponse,
  LanKhamQuanTriResponse,
} from "@/types/consultation.type";

/** One visit in the shape both print templates read (prescription and exam record). */
export interface PrintVisitData {
  patient: {
    hoTen: string;
    maNguoiBenh: string | null;
    ngaySinh: string | null;
    gioiTinh: GioiTinh | null;
    cccd: string | null;
    soBaoHiemYTe: string | null;
    soDienThoai: string | null;
    diaChi: string | null;
  };
  guardian: { hoTen: string; quanHe: QuanHeGiamHo | null; soDienThoai: string | null } | null;
  visit: {
    /** YYYY-MM-DD */
    ngayKham: string;
    /** HH:mm */
    gioKham: string | null;
    maLuotKham: string | null;
    maTraCuu: string | null;
    /** "TS.BS Nguyễn Văn An" */
    bacSi: string | null;
    chuyenKhoa: string | null;
    /** "Phòng 101 · Tầng 1" */
    phongKham: string | null;
  };
  ketQua: ExamResultRecordData | null;
  /** ketQua.ngaySuaCuoi */
  editedAt: string | null;
}

/** The doctor's name and specialty, when the source payload does not carry them. */
export interface PrintDoctorInfo {
  hoTen: string;
  hocVi?: string | null;
  tenChuyenKhoa?: string | null;
}

const text = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

const doctorName = (hocVi: string | null | undefined, hoTen: string | null | undefined) =>
  text([text(hocVi), text(hoTen)].filter(Boolean).join(" "));

const roomLabel = (room: { tenPhong: string; tang?: string | null } | null | undefined) => {
  const name = text(room?.tenPhong);
  if (!name) return null;
  const floor = text(room?.tang);
  return floor ? `${name} · ${floor}` : name;
};

/** "YYYY-MM-DDTHH:mm:ss" → date and time parts. */
const splitDateTime = (value: string) => ({
  ngayKham: value.slice(0, 10),
  gioKham: text(value.slice(11, 16)),
});

function guardianOf(
  guardian: { hoTen: string; quanHe?: QuanHeGiamHo | null; soDienThoai?: string | null } | null | undefined,
): PrintVisitData["guardian"] {
  const hoTen = text(guardian?.hoTen);
  if (!guardian || !hoTen) return null;
  return {
    hoTen,
    quanHe: guardian.quanHe ?? null,
    soDienThoai: text(guardian.soDienThoai),
  };
}

function patientOf(p: HoSoKhamResponse["hoSoBenhNhan"]): PrintVisitData["patient"] {
  return {
    hoTen: p.hoTen,
    maNguoiBenh: text(p.maNguoiBenh),
    ngaySinh: text(p.ngaySinh),
    gioiTinh: p.gioiTinh ?? null,
    cccd: text(p.cccd),
    soBaoHiemYTe: text(p.soBaoHiemYTe),
    soDienThoai: text(p.soDienThoai),
    diaChi: text(p.diaChi),
  };
}

/** Admin visit detail. The full CCCD is kept: the readers are staff. */
export function fromLanKhamQuanTri(d: LanKhamQuanTriResponse): PrintVisitData {
  const { lichHen, ketQua } = d;
  return {
    patient: patientOf(d.hoSoBenhNhan),
    guardian: guardianOf(lichHen.nguoiGiamHo),
    visit: {
      ...splitDateTime(lichHen.gioKhamDuKien),
      maLuotKham: text(lichHen.maLuotKham),
      maTraCuu: text(lichHen.maTraCuu),
      bacSi: doctorName(lichHen.bacSi?.hocVi, lichHen.bacSi?.hoTen),
      chuyenKhoa: text(lichHen.chuyenKhoa?.ten),
      phongKham: roomLabel(lichHen.phongKham),
    },
    ketQua: ketQua ?? null,
    editedAt: text(ketQua?.ngaySuaCuoi),
  };
}

/**
 * The doctor's own chart. Its `lichHen.bacSi` and `chuyenKhoa` come back null, so the
 * doctor comes from the logged-in doctor's profile; null leaves the name blank.
 */
export function fromHoSoKham(h: HoSoKhamResponse, doctor: PrintDoctorInfo | null): PrintVisitData {
  const { lichHen } = h;
  const ketQua = h.ketQua ?? null;
  return {
    patient: patientOf(h.hoSoBenhNhan),
    guardian: guardianOf(lichHen.nguoiGiamHo),
    visit: {
      ...splitDateTime(lichHen.gioKhamDuKien),
      maLuotKham: text(lichHen.maLuotKham),
      maTraCuu: text(lichHen.maTraCuu),
      bacSi: doctor
        ? doctorName(doctor.hocVi, doctor.hoTen)
        : doctorName(lichHen.bacSi?.hocVi, lichHen.bacSi?.hoTen),
      chuyenKhoa: text(doctor?.tenChuyenKhoa) ?? text(lichHen.chuyenKhoa?.ten),
      phongKham: roomLabel(lichHen.phongKham),
    },
    ketQua,
    editedAt: text(ketQua?.ngaySuaCuoi),
  };
}

/**
 * Public medical book: one entry per visit, in the order given. Patient-facing shape:
 * masked CCCD only; phone, address and BHYT are left out.
 */
export function fromHoSoNguoiBenh(detail: HoSoNguoiBenhResponse): PrintVisitData[] {
  const { benhNhan, tomTat } = detail;
  const patient: PrintVisitData["patient"] = {
    hoTen: benhNhan.hoTen,
    maNguoiBenh: text(tomTat.maNguoiBenh),
    ngaySinh: text(benhNhan.ngaySinh),
    gioiTinh: benhNhan.gioiTinh ?? null,
    cccd: text(benhNhan.cccdChe),
    soBaoHiemYTe: null,
    soDienThoai: null,
    diaChi: null,
  };
  return detail.luotKham.map((luot) => {
    const guardianName = text(luot.hoTenNguoiGiamHo);
    return {
      patient,
      guardian: guardianName ? { hoTen: guardianName, quanHe: null, soDienThoai: null } : null,
      visit: {
        ngayKham: luot.ngayKham.slice(0, 10),
        gioKham: text(luot.gioKham?.slice(0, 5)),
        maLuotKham: text(luot.maLuotKham),
        maTraCuu: text(luot.maTraCuu),
        bacSi: doctorName(luot.bacSi?.hocVi, luot.bacSi?.hoTen),
        chuyenKhoa: text(luot.tenChuyenKhoa),
        phongKham: roomLabel(luot.phongKham),
      },
      ketQua: luot.ketQua ?? null,
      editedAt: text(luot.ketQua?.ngaySuaCuoi),
    };
  });
}
