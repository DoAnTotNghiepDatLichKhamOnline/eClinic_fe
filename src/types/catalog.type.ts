import type {
  LoaiAnhBacSi,
  TrangThaiBacSi,
  TrangThaiTaiKhoan,
  TrangThaiPhongKham,
} from "./common.type";

// Re-export common types for convenience
export type {
  LoaiAnhBacSi,
  TrangThaiBacSi,
  TrangThaiTaiKhoan,
  TrangThaiPhongKham,
};

// ==========================================
// 1. CHUYÊN KHOA (SPECIALTY)
// ==========================================

export interface ChuyenKhoaResponse {
  id: number;
  tenChuyenKhoa: string;
  moTa: string | null;
  tenChuyenKhoaEn?: string | null;
  moTaEn?: string | null;
  trieuChung?: string | null;
  trieuChungEn?: string | null;
  anhMinhHoa?: string | null;
}

export interface ChuyenKhoaRequest {
  tenChuyenKhoa: string;
  moTa?: string | null;
  tenChuyenKhoaEn?: string | null;
  moTaEn?: string | null;
  trieuChung?: string | null;
  trieuChungEn?: string | null;
}

export interface GetChuyenKhoaParams {
  tuKhoa?: string;
  trang?: number;
  kichThuoc?: number;
}

// ==========================================
// 2. BÁC SĨ - CÔNG KHAI (DOCTOR - PUBLIC)
// ==========================================

export interface BacSiResponse {
  id: number;
  hoTen: string;
  anhDaiDien: string | null;
  hocVi: string | null;
  chucVu: string | null;
  soNamKinhNghiem: number | null;
  namBatDauHanhNghe?: number | null;
  gioiThieuNgan: string | null;
  idChuyenKhoa: number;
  tenChuyenKhoa: string;
  diemDanhGia: number | null;
  soDanhGia: number;
  chucVuEn?: string | null;
  gioiThieuNganEn?: string | null;
}

export interface AnhBacSiResponse {
  id: number;
  loai: LoaiAnhBacSi;
  url: string;
  chuThich: string | null;
  chuThichEn?: string | null;
}

export interface BacSiChiTietResponse extends BacSiResponse {
  tieuSu: string | null;
  tieuSuEn?: string | null;
  quaTrinhDaoTao: string[];
  quaTrinhDaoTaoEn?: string[];
  quaTrinhCongTac: string[];
  quaTrinhCongTacEn?: string[];
  linhVucKhamChua: string[];
  linhVucKhamChuaEn?: string[];
  giaiThuong?: string[];
  giaiThuongEn?: string[];
  congTrinhNghienCuu?: string[];
  congTrinhNghienCuuEn?: string[];
  /** Admin-verified certifications, localized by the API (DOANTOTNGH-36). */
  chungChi?: string[];
  ngonNguKham?: string[];
  soGiayPhep?: string | null;
  ngayCapGiayPhep?: string | null;
  noiCapGiayPhep?: string | null;
  noiCapGiayPhepEn?: string | null;
  phamViHanhNghe?: string | null;
  phamViHanhNgheEn?: string | null;
  phienBanHoSo?: number;
  anh: AnhBacSiResponse[];
}

export interface GetBacSiParams {
  idChuyenKhoa?: number;
  tuKhoa?: string;
  ngay?: string;
  buoi?: BuoiKham;
  trang?: number;
  kichThuoc?: number;
}

export type BuoiKham = "SANG" | "CHIEU" | "TOI";

// ==========================================
// 3. PHÒNG KHÁM (CLINIC)
// ==========================================

export interface PhongKhamResponse {
  id: number;
  tenPhong: string;
  tang: string | null;
  idChuyenKhoa: number;
  tenChuyenKhoa: string;
  tenPhongEn?: string | null;
  tangEn?: string | null;
}

export interface PhongKhamRequest {
  tenPhong: string;
  tang?: string | null;
  idChuyenKhoa: number;
  tenPhongEn?: string | null;
  tangEn?: string | null;
}

export interface GetPhongKhamParams {
  idChuyenKhoa?: number;
}

// ==========================================
// 4. QUẢN TRỊ BÁC SĨ (DOCTOR - ADMIN)
// ==========================================

/** Light row for admin dropdowns (every doctor, inactive included, no aggregates). */
export interface BacSiLuaChonResponse {
  id: number;
  hoTen: string;
  hocVi: string | null;
  idChuyenKhoa: number;
  tenChuyenKhoa: string;
  trangThai: TrangThaiBacSi;
  trangThaiTaiKhoan: TrangThaiTaiKhoan;
}

export interface BacSiQuanTriResponse {
  id: number;
  maBacSi: string;
  hoTen: string;
  email: string;
  soDienThoai: string | null;
  anhDaiDien: string | null;
  hocVi: string | null;
  chucVu?: string | null;
  soGiayPhep: string | null;
  idChuyenKhoa: number;
  tenChuyenKhoa: string;
  soLuotDaKham: number;
  trangThai: TrangThaiBacSi;
  trangThaiTaiKhoan: TrangThaiTaiKhoan;
  phaiDoiMatKhau: boolean;
  /** Upcoming active shifts that have not started. */
  soCaSapToi: number;
  /** Inactive, but upcoming shifts or the login are still live: run "ngừng công tác" again to finish. */
  ngungCongTacChuaXong: boolean;
}

export interface HoSoBacSiQuanTriResponse {
  id: number;
  maBacSi: string;
  hoTen: string;
  email: string;
  soDienThoai: string | null;
  anhDaiDien: string | null;
  soGiayPhep: string | null;
  ngayCapGiayPhep?: string | null;
  noiCapGiayPhep?: string | null;
  noiCapGiayPhepEn?: string | null;
  phamViHanhNghe?: string | null;
  phamViHanhNgheEn?: string | null;
  trangThai: TrangThaiBacSi;
  trangThaiTaiKhoan: TrangThaiTaiKhoan;
  phaiDoiMatKhau: boolean;
  hocVi: string | null;
  chucVu: string | null;
  soNamKinhNghiem: number | null;
  namBatDauHanhNghe?: number | null;
  phienBanHoSo?: number;
  gioiThieuNgan: string | null;
  idChuyenKhoa: number;
  tenChuyenKhoa: string;
  tieuSu: string | null;
  quaTrinhDaoTao: string[];
  quaTrinhCongTac: string[];
  linhVucKhamChua: string[];
  giaiThuong?: string[];
  giaiThuongEn?: string[];
  congTrinhNghienCuu?: string[];
  congTrinhNghienCuuEn?: string[];
  /** Admin-only; the doctor sees it read-only. */
  chungChi?: string[];
  chungChiEn?: string[];
  ngonNguKham?: string[];
  anh: AnhBacSiResponse[];
  chucVuEn?: string | null;
  gioiThieuNganEn?: string | null;
  tieuSuEn?: string | null;
  quaTrinhDaoTaoEn?: string[];
  quaTrinhCongTacEn?: string[];
  linhVucKhamChuaEn?: string[];
}

/** Creates the login and the whole bilingual profile in one request; every profile field is optional. */
export interface ThemBacSiRequest extends Omit<CapNhatHoSoBacSiRequest, "phienBan"> {
  hoTen: string;
  email: string;
  soDienThoai?: string | null;
  idChuyenKhoa: number;
  soGiayPhep?: string | null;
}

export interface SuaBacSiRequest {
  hoTen: string;
  soDienThoai?: string | null;
  idChuyenKhoa: number;
  soGiayPhep?: string | null;
}

export interface CapNhatHoSoBacSiRequest {
  /** `phienBanHoSo` the form was loaded with; a stale one is refused with 409 DU_LIEU_DA_THAY_DOI. */
  phienBan: number;
  hocVi?: string | null;
  chucVu?: string | null;
  namBatDauHanhNghe?: number | null;
  gioiThieuNgan?: string | null;
  tieuSu?: string | null;
  quaTrinhDaoTao?: string[];
  quaTrinhCongTac?: string[];
  linhVucKhamChua?: string[];
  giaiThuong?: string[];
  giaiThuongEn?: string[];
  congTrinhNghienCuu?: string[];
  congTrinhNghienCuuEn?: string[];
  chungChi?: string[];
  chungChiEn?: string[];
  ngonNguKham?: string[];
  ngayCapGiayPhep?: string | null;
  noiCapGiayPhep?: string | null;
  noiCapGiayPhepEn?: string | null;
  phamViHanhNghe?: string | null;
  phamViHanhNgheEn?: string | null;
  chucVuEn?: string | null;
  gioiThieuNganEn?: string | null;
  tieuSuEn?: string | null;
  quaTrinhDaoTaoEn?: string[];
  quaTrinhCongTacEn?: string[];
  linhVucKhamChuaEn?: string[];
}

export interface CapNhatHoSoBacSiToiRequest {
  phienBan: number;
  gioiThieuNgan?: string | null;
  gioiThieuNganEn?: string | null;
  tieuSu?: string | null;
  tieuSuEn?: string | null;
  ngonNguKham?: string[];
  quaTrinhDaoTao?: string[];
  quaTrinhDaoTaoEn?: string[];
  quaTrinhCongTac?: string[];
  quaTrinhCongTacEn?: string[];
  linhVucKhamChua?: string[];
  linhVucKhamChuaEn?: string[];
  giaiThuong?: string[];
  giaiThuongEn?: string[];
  congTrinhNghienCuu?: string[];
  congTrinhNghienCuuEn?: string[];
}

export interface CapNhatAnhBacSiRequest {
  loai: LoaiAnhBacSi;
  chuThich?: string | null;
  chuThichEn?: string | null;
}

export interface ChuThichAnhBacSiToiRequest {
  chuThich?: string;
  chuThichEn?: string;
  loai?: LoaiAnhBacSi;
}

export interface SapXepAnhBacSiRequest {
  idAnh: number[];
}

export interface NgungCongTacRequest {
  lyDo: string;
}

export interface AnhHuongNgungCongTacResponse {
  soCaSapToi: number;
  soLichHenBiAnhHuong: number;
}

export interface KetQuaNgungCongTacResponse {
  bacSi: HoSoBacSiQuanTriResponse;
  soCaDaHuy: number;
  soLichHenCanDoi: number;
}

/** 1 ca đã hủy không khôi phục được khi bác sĩ công tác lại (vướng lịch); ngày / giờ null khi ca lỗi bất thường. */
export interface CaBoQua {
  idLichLamViec: number;
  ngay: string | null;
  gioBatDau: string | null;
  gioKetThuc: string | null;
  tenPhong: string | null;
  lyDo: string;
}

export interface KetQuaCongTacLaiResponse {
  bacSi: HoSoBacSiQuanTriResponse;
  soCaKhoiPhuc: number;
  soCaDoiPhong: number;
  soLichHenKhoiPhuc: number;
  cacCaBoQua: CaBoQua[];
}

export interface GetBacSiQuanTriParams {
  tuKhoa?: string;
  idChuyenKhoa?: number;
  trangThai?: TrangThaiBacSi;
  trang?: number;
  kichThuoc?: number;
}

// ==========================================
// 5. QUẢN TRỊ PHÒNG KHÁM (CLINIC - ADMIN)
// ==========================================

/** Light row for admin dropdowns (every room, inactive included, no aggregates). */
export interface PhongKhamLuaChonResponse {
  id: number;
  tenPhong: string;
  tang: string | null;
  idChuyenKhoa: number;
  tenChuyenKhoa: string;
  trangThai: TrangThaiPhongKham;
}

export interface PhongKhamQuanTriResponse {
  id: number;
  tenPhong: string;
  tang: string | null;
  idChuyenKhoa: number;
  tenChuyenKhoa: string;
  trangThai: TrangThaiPhongKham;
  soCaSapToi: number;
  tenPhongEn?: string | null;
  tangEn?: string | null;
}

export interface GetPhongKhamQuanTriParams {
  tuKhoa?: string;
  idChuyenKhoa?: number;
  trangThai?: TrangThaiPhongKham;
  trang?: number;
  kichThuoc?: number;
}

export interface ThuocResponse {
  id: number;
  tenThuoc: string;
  hoatChat?: string | null;
  hamLuong?: string | null;
  dangBaoChe?: string | null;
  dangBaoCheEn?: string | null;
  duongDung?: string | null;
  donVi: string | null;
  moTa: string | null;
  daXacMinh: boolean;
  trangThai: "DANG_DUNG" | "NGUNG_DUNG";
  coBaoHiem?: boolean;
  donGia?: number | null;
  tenBacSiTao?: string | null;
  soLanKe: number;
  donViEn?: string | null;
  moTaEn?: string | null;
}

export interface ThuocRequest {
  tenThuoc: string;
  hoatChat?: string | null;
  hamLuong?: string | null;
  dangBaoChe?: string | null;
  dangBaoCheEn?: string | null;
  duongDung?: string | null;
  donVi?: string | null;
  moTa?: string | null;
  donViEn?: string | null;
  moTaEn?: string | null;
  coBaoHiem: boolean;
  donGia: number;
}

export interface GetThuocParams {
  tuKhoa?: string;
  daXacMinh?: boolean;
  trangThai?: "DANG_DUNG" | "NGUNG_DUNG";
  trang?: number;
  kichThuoc?: number;
}
