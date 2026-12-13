import type { GioiTinh, QuanHeGiamHo, TrangThaiLichHen } from "./common.type";
import type { BacSiTomTatResponse, LichHenQuanTriResponse, TrangThaiHangDoi } from "./booking.type";

export interface SinhHieu {
  mach?: number;
  nhietDo?: number;
  huyetApTamThu?: number;
  huyetApTamTruong?: number;
  nhipTho?: number;
  canNang?: number;
  chieuCao?: number;
}

export interface Icd10Item {
  ma: string;
  ten: string;
  manTinh: boolean;
}

export interface ThuocGoiYItem {
  id: number;
  tenThuoc: string;
  hoatChat?: string | null;
  hamLuong?: string | null;
  dangBaoChe?: string | null;
  duongDung?: string | null;
  donVi: string | null;
  coBaoHiem?: boolean;
  donGia?: number;
}

export interface DongThuocRequest {
  idThuoc: number;
  lieuDung?: string;
  soLanMoiNgay?: number;
  soNgayDung: number;
  soLuong: number;
  ghiChuSuDung?: string | null;
}

export interface DongThuocChiTiet extends DongThuocRequest {
  tenThuoc: string;
  hoatChat?: string | null;
  hamLuong?: string | null;
  dangBaoChe?: string | null;
  duongDung?: string | null;
  donVi?: string | null;
  coBaoHiem?: boolean;
  donGia?: number;
}

export interface GhiKetQuaKhamRequest {
  lyDoKham?: string;
  sinhHieu?: SinhHieu;
  khamLamSang?: string;
  chanDoan: string;
  maIcdChinh?: string;
  chanDoanKemTheo?: string;
  ghiChu?: string | null;
  ngayTaiKhamDeXuat?: string | null;
  donThuoc?: DongThuocRequest[];
  lyDoSua?: string;
  phienBan?: number;
}

export interface KetQuaKhamChiTiet {
  id?: number;
  lyDoKham?: string | null;
  sinhHieu?: SinhHieu | null;
  khamLamSang?: string | null;
  chanDoan: string;
  maIcdChinh?: string | null;
  icdChinh?: Icd10Item | null;
  chanDoanKemTheo?: string | null;
  ghiChu?: string | null;
  ngayTaiKhamDeXuat?: string | null;
  donThuoc?: DongThuocChiTiet[];
  phienBan?: number;
  hanSua?: string;
  ngaySuaCuoi?: string | null;
  lyDoSua?: string | null;
  maSoKham?: string | null;
  linkSoKham?: string | null;
}

/**
 * Phần chỉ đọc của một kết quả khám, đủ để hiển thị hồ sơ bệnh án.
 * Cả `KetQuaKhamResponse` (bệnh nhân) và `KetQuaKhamChiTiet` (bác sĩ) đều khớp kiểu này.
 */
export interface ExamResultRecordData {
  lyDoKham?: string | null;
  khamLamSang?: string | null;
  chanDoan: string;
  maIcdChinh?: string | null;
  icdChinh?: { ma: string; ten: string; manTinh?: boolean } | null;
  chanDoanKemTheo?: string | null;
  ghiChu?: string | null;
  ngayTaiKhamDeXuat?: string | null;
  sinhHieu?: SinhHieu | null;
  donThuoc?: ReadonlyArray<{
    tenThuoc: string;
    hamLuong?: string | null;
    hoatChat?: string | null;
    lieuDung?: string | null;
    soLanMoiNgay?: number | null;
    ghiChuSuDung?: string | null;
    soNgayDung?: number | null;
    soLuong?: number | null;
    donVi?: string | null;
    /** Mã đường dùng (backend DuongDungThuoc: UONG, TIEM, …) hoặc chữ tự do. */
    duongDung?: string | null;
  }> | null;
}

export interface DoiChieuThongTin {
  canDoiChieu: boolean;
  hoTenDaNhap?: string | null;
  ngaySinhDaNhap?: string | null;
  gioiTinhDaNhap?: GioiTinh | null;
  hoTenGiamHoDaNhap?: string | null;
}

export interface HoSoBenhNhanEMR {
  id: number;
  cccd?: string | null;
  hoTen: string;
  ngaySinh?: string | null;
  tuoi?: number;
  gioiTinh?: GioiTinh;
  soDienThoai: string;
  diaChi?: string | null;
  soBaoHiemYTe?: string | null;
  tienSuBenhLy?: string | null;
  daLienKetTaiKhoan?: boolean;
  /** Mã người bệnh (BN…) cố định của hồ sơ. */
  maNguoiBenh?: string | null;
}

export interface LichHenEMR {
  id: number;
  maTraCuu: string;
  maPhieuKham?: string;
  soThuTu: number;
  gioKhamDuKien: string;
  trangThai: TrangThaiLichHen;
  lyDoHuy?: string | null;
  phongKham?: {
    id: number;
    tenPhong: string;
    tang?: string | null;
  } | null;
  maLuotKham?: string | null;
  /** null trong hồ sơ khám của chính bác sĩ (backend không gửi). */
  bacSi?: BacSiTomTatResponse | null;
  /** null trong hồ sơ khám của chính bác sĩ (backend không gửi). */
  chuyenKhoa?: { id: number; ten: string } | null;
  lyDoKham: string;
  doiChieu: DoiChieuThongTin;
  benhNhan: {
    hoTen: string;
    soDienThoai: string;
  };
  nguoiGiamHo?: {
    hoTen: string;
    quanHe?: QuanHeGiamHo | null;
    soDienThoai: string;
  } | null;
}

export interface LanKhamTruocItem {
  idLichHen: number;
  maTraCuu: string;
  ngay?: string;
  gioKhamDuKien: string;
  bacSi: {
    id: number;
    hoTen: string;
    hocVi?: string | null;
  };
  tenChuyenKhoa: string;
  trangThai: TrangThaiLichHen;
  lyDoKham?: string | null;
  ketQua?: KetQuaKhamChiTiet | null;
}

/** Bộ lọc danh sách lượt đã khám của 1 hồ sơ (quản trị viên). Ngày dạng YYYY-MM-DD. */
export interface GetLanKhamQuanTriParams {
  idBacSi?: number;
  idChuyenKhoa?: number;
  tuNgay?: string;
  denNgay?: string;
  trang?: number;
  kichThuoc?: number;
}

/** 1 lượt đã khám xong cho quản trị viên (backend LanKhamQuanTriResponse). */
export interface LanKhamQuanTriResponse {
  lichHen: LichHenQuanTriResponse;
  /** Tuổi tính tại giờ khám. */
  hoSoBenhNhan: HoSoBenhNhanEMR;
  /** null khi bác sĩ chưa nhập hồ sơ khám. */
  ketQua: KetQuaKhamChiTiet | null;
  idLanKhamCuHon: number | null;
  idLanKhamMoiHon: number | null;
}

/** Chẩn đoán lặp lại (≥ 2 lần khám trước) hoặc mạn tính, gom theo mã ICD hay nội dung chẩn đoán. */
export interface RecurringDiagnosis {
  key: string;
  label: string;
  icdCode: string | null;
  count: number;
  lastSeenAt: string;
  chronic: boolean;
}

/** Sinh hiệu đo gần nhất ở các lần khám trước. */
export interface LatestVitals {
  sinhHieu: SinhHieu;
  measuredAt: string;
  doctorName: string;
}

/** Giấy tờ còn thiếu trước khi hoàn thành khám (DinhDanhKhiKham.Thieu ở backend). */
export type DinhDanhConThieu = "CCCD" | "CCCD_GIAM_HO" | "SO_BAO_HIEM_Y_TE";

export interface HoSoKhamResponse {
  lichHen: LichHenEMR;
  hoSoBenhNhan: HoSoBenhNhanEMR;
  lanKhamTruoc: LanKhamTruocItem[];
  ketQua?: KetQuaKhamChiTiet | null;
  /** Bệnh nhân khai có BHYT lúc đặt lịch: số thẻ BHYT bắt buộc trước khi hoàn thành khám. */
  coBaoHiemYTe: boolean;
  /** CCCD người giám hộ đã ghi cho lượt khám này. */
  cccdGiamHo?: string | null;
  /** Số CCCD đã nhập thuộc hồ sơ của tài khoản khác: chờ quản trị viên duyệt gộp, vẫn hoàn thành khám được. */
  choGopHoSo: boolean;
  /** Rỗng = đủ giấy tờ để hoàn thành khám. */
  dinhDanhConThieu: DinhDanhConThieu[];
}

export interface SuaHoSoBenhNhanEMRRequest {
  hoTen: string;
  ngaySinh: string;
  gioiTinh?: GioiTinh;
  soDienThoai: string;
  cccd?: string;
  soBaoHiemYTe?: string;
  diaChi?: string;
  /** CCCD người giám hộ trên lịch hẹn, cho trẻ dưới 14 tuổi chưa có CCCD. */
  cccdGiamHo?: string;
}

export interface LichHenTrongNgayParams {
  ngay?: string;
  idLichLamViec?: number;
  soThuTu?: number;
  tuKhoa?: string;
}

export interface LichHenTrongNgayItem {
  id: number;
  idHoSoBenhNhan?: number;
  soThuTu: number;
  gioKhamDuKien: string;
  maTraCuu: string;
  trangThai: TrangThaiLichHen;
  /** Trạng thái trong hàng đợi khám; null khi lịch hẹn không thuộc hàng đợi (đã hủy, chờ đổi lịch). */
  trangThaiHangDoi: TrangThaiHangDoi | null;
  /** Lúc được đưa lại hàng đợi sau khi vắng mặt (xếp sau cùng); null nếu không. */
  xepLaiLuc: string | null;
  /** Ca khám đã hủy, bệnh nhân phải đổi lịch: không khám được, không nằm trong hàng đợi. */
  canDoiLich: boolean;
  lyDoKham: string;
  benhNhan: {
    id?: number;
    hoTen: string;
    ngaySinh?: string | null;
    tuoi?: number;
    gioiTinh?: GioiTinh;
    soDienThoai: string;
  };
  doiChieu: DoiChieuThongTin;
}

export interface LichSuSuaItem {
  phienBan: number;
  ngaySua: string;
  bacSi: {
    id: number;
    hoTen: string;
  };
  lyDo: string;
  cacTruongDoi: string[];
  truoc?: KetQuaKhamChiTiet | Record<string, unknown>;
  sau?: KetQuaKhamChiTiet | Record<string, unknown>;
}

export interface LichSuSuaBenhAnResponse {
  idLichHen: number;
  maTraCuu: string;
  phienBanHienTai: number;
  ngayGhiNhan: string;
  cacLanSua: LichSuSuaItem[];
}

/** Sinh hiệu dạng chuỗi, đúng như ô nhập trên form khám. */
export interface ExamVitals {
  mach: string;
  nhietDo: string;
  huyetApTamThu: string;
  huyetApTamTruong: string;
  nhipTho: string;
  canNang: string;
  chieuCao: string;
}

/** Toàn bộ dữ liệu form khám mà bản nháp lưu và khôi phục. */
export interface ExamFormSnapshot {
  lyDoKham: string;
  khamLamSang: string;
  chanDoan: string;
  chanDoanKemTheo: string;
  ghiChu: string;
  ngayTaiKhamDeXuat: string;
  lyDoSua: string;
  vitals: ExamVitals;
  icdKeyword: string;
  selectedIcd: Icd10Item | null;
  prescriptionRows: DongThuocChiTiet[];
}

/** Bản nháp form khám lưu trên máy chủ (GET/PUT .../lich-hen/{id}/ban-nhap). */
export interface BanNhapKhamResponse {
  /** `ketQua.phienBan` lúc lưu; null khi chưa có kết quả khám. */
  phienBanNen: number | null;
  /** JSON form khám; null khi chưa lưu tạm. */
  duLieu: unknown;
  ngayCapNhat: string;
}

export interface LuuBanNhapKhamRequest {
  phienBanNen: number | null;
  duLieu: { v: 1; data: ExamFormSnapshot };
}
