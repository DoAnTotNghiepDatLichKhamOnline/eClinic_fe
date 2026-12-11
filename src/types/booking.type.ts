import type {
	TrangThaiLienKet,
	GioiTinh,
	TrangThaiLichHen,
	TrangThaiLichLamViec,
	TrangThaiYeuCau,
	LoaiYeuCauDoiLich,
	LocLichHen,
	PhamViLichHen,
	NguoiDatLich,
	QuanHeGiamHo,
	KenhDatLich,
	SuKienLichHen,
	LoaiNguoiThucHien
} from './common.type';

// Re-export common types
export type {
	TrangThaiLienKet,
	GioiTinh,
	TrangThaiLichHen,
	TrangThaiLichLamViec,
	TrangThaiYeuCau,
	LoaiYeuCauDoiLich,
	LocLichHen,
	PhamViLichHen,
	NguoiDatLich,
	QuanHeGiamHo,
	KenhDatLich,
	SuKienLichHen,
	LoaiNguoiThucHien
};

// ==========================================
// 1. TÓM TẮT & KHUNG GIỜ (SLOTS & SUMMARIES)
// ==========================================

export interface BacSiTomTatResponse {
	id: number;
	hoTen: string;
	hocVi: string | null;
	anhDaiDien: string | null;
}

export interface PhongKhamTomTatResponse {
	id: number;
	tenPhong: string;
	tang: string | null;
}

export interface KhungGioResponse {
	gioBatDau: string;
	gioKetThuc: string;
	tongSoCho: number;
	soChoConLai: number;
	hetCho: boolean;
}

export interface CaKhamResponse {
	idLichLamViec: number;
	ngay: string;
	gioBatDau: string;
	gioKetThuc: string;
	soLuotToiDaMoiGio: number;
	thoiLuongLuotPhut: number;
	bacSi: BacSiTomTatResponse;
	phongKham: PhongKhamTomTatResponse;
	khungGio: KhungGioResponse[];
}

export interface KhungGioGopResponse {
	gioBatDau: string;
	gioKetThuc: string;
	tongSoCho: number;
	soChoConLai: number;
	hetCho: boolean;
	soBacSi: number;
}

export interface NgayConChoResponse {
	ngay: string;
	soChoConLai: number;
}

export interface NgaySomNhatResponse {
	idBacSi: number;
	ngay: string;
	soChoConLai: number;
}

// ==========================================
// 2. PHIẾU KHÁM & ĐẶT LỊCH (BOOKING & APPOINTMENT)
// ==========================================

export interface BenhNhanPhieuKhamResponse {
	hoTen: string;
	namSinh: number | null;
	gioiTinh: GioiTinh;
	cccd: string | null;
	soDienThoai: string | null;
	/** Masked, e.g. d***@example.com; null when the appointment has no email. */
	email: string | null;
}

export interface NguoiGiamHoPhieuKhamResponse {
	hoTen: string;
	quanHe: QuanHeGiamHo;
	soDienThoai: string;
}

export interface DatLichResponse {
	maPhieuKham: string;
	maTraCuu: string;
	linkPhieuKham: string;
	soThuTu: number;
	ngay: string;
	gioKhamDuKien: string;
	gioBatDauKhung: string;
	gioKetThucKhung: string;
	trangThai: TrangThaiLichHen;
	bacSi: BacSiTomTatResponse;
	phongKham: PhongKhamTomTatResponse;
	hoTenBenhNhan: string;
	hoTenNguoiGiamHo: string | null;
	luuVaoTaiKhoan: boolean;
	bacSiDoPhongKhamXep: boolean;
}

export interface PhieuKhamResponse {
	maPhieuKham: string;
	maTraCuu: string;
	linkPhieuKham: string;
	trangThai: TrangThaiLichHen;
	soThuTu: number;
	ngay: string;
	gioKhamDuKien: string;
	gioBatDauKhung: string;
	gioKetThucKhung: string;
	bacSi: BacSiTomTatResponse;
	tenChuyenKhoa: string;
	phongKham: PhongKhamTomTatResponse;
	lyDoKham: string;
	ngayDat: string;
	benhNhan: BenhNhanPhieuKhamResponse;
	nguoiGiamHo: NguoiGiamHoPhieuKhamResponse | null;
	canNguoiGiamHoDiCung: boolean;
	lyDoHuy: string | null;
	duocHuyDoi: boolean;
	hanHuyDoi: string | null;
	canDoiLich: boolean;
	daDoiBacSi: boolean;
	/** Mã lượt khám: chỉ có sau khi khám xong. */
	maLuotKham?: string | null;
	/** Hồ sơ người bệnh của lượt khám: chỉ có sau khi khám xong. */
	hoSoNguoiBenh?: HoSoNguoiBenhPhieuKham | null;
}

export interface HoSoNguoiBenhPhieuKham {
	maNguoiBenh: string;
	/** Token QR hồ sơ, dùng cho ảnh QR và link /ho-so/:ma. */
	maToken: string;
	lienKet: string;
}

export interface LichHenCuaToiResponse {
	id?: number;
	ngaySinhBenhNhan?: string | null;
	maPhieuKham: string;
	maTraCuu: string;
	linkPhieuKham: string;
	trangThai: TrangThaiLichHen;
	soThuTu: number;
	ngay: string;
	gioKhamDuKien: string;
	gioBatDauKhung: string;
	gioKetThucKhung: string;
	bacSi: BacSiTomTatResponse;
	tenChuyenKhoa: string;
	phongKham: PhongKhamTomTatResponse;
	hoTenBenhNhan: string;
	laBanThan: boolean;
	hoTenNguoiGiamHo: string | null;
	lyDoKham: string;
	ngayDat: string;
	nguoiDat: NguoiDatLich;
	thongTinKhacHoSo: boolean;
	lyDoHuy: string | null;
	duocHuyDoi: boolean;
	hanHuyDoi: string;
	canDoiLich: boolean;
	/** Mã lượt khám: chỉ có sau khi khám xong. */
	maLuotKham?: string | null;
	doiChieu?: {
		canDoiChieu: boolean;
		hoTenDaNhap?: string;
		ngaySinhDaNhap?: string;
	};
}

export interface SinhHieu {
	mach?: number;
	nhietDo?: number;
	huyetApTamThu?: number;
	huyetApTamTruong?: number;
	nhipTho?: number;
	canNang?: number;
	chieuCao?: number;
}

export interface Icd10GoiY {
	ma: string;
	ten: string;
	manTinh: boolean;
}

export interface DonThuoc {
	idThuoc?: number;
	tenThuoc: string;
	hoatChat?: string | null;
	hamLuong?: string | null;
	duongDung?: string | null;
	donVi: string;
	donViTinh?: string | null;
	lieuDung: string;
	cachDung?: string | null;
	soLanMoiNgay?: number | null;
	soNgayDung?: number | null;
	soLuong?: number | null;
	ghiChuSuDung?: string | null;
}

export interface DongThuocRequest {
	idThuoc: number;
	lieuDung?: string;
	soLanMoiNgay?: number;
	soNgayDung: number;
	soLuong: number;
	ghiChuSuDung?: string | null;
}

export interface KetQuaKhamResponse {
	lyDoKham?: string | null;
	sinhHieu?: SinhHieu | null;
	khamLamSang?: string | null;
	chanDoan: string;
	maIcdChinh?: string | null;
	icdChinh?: Icd10GoiY | null;
	chanDoanKemTheo?: string | null;
	ghiChu: string | null;
	ngayTaiKhamDeXuat: string | null;
	donThuoc: DonThuoc[];
	phienBan?: number;
	ngaySuaCuoi?: string | null;
	hanSua?: string;
}

export interface DanhGiaCuaToiResponse {
	soSao: number;
	nhanXet: string | null;
	ngayTao: string;
	duocSuaDen: string;
}

export interface LichHenChiTietCuaToiResponse {
	lichHen: LichHenCuaToiResponse;
	ngaySinhBenhNhan: string;
	gioiTinhBenhNhan: GioiTinh;
	soDienThoaiLienHe: string | null;
	emailLienHe: string | null;
	ketQua: KetQuaKhamResponse | null;
	duocDanhGia: boolean;
	danhGia: DanhGiaCuaToiResponse | null;
}

export interface LanKhamCuaToiResponse {
	lichHen: LichHenCuaToiResponse;
	ketQua: KetQuaKhamResponse;
}

// ==========================================
// 3. HỒ SƠ BỆNH NHÂN & NGƯỜI THÂN (PATIENT RECORDS)
// ==========================================

export interface HoSoCuaToiResponse {
	trangThaiLienKet: TrangThaiLienKet;
	cccd: string | null;
	hoTen: string | null;
	ngaySinh: string | null;
	gioiTinh: GioiTinh | null;
	soDienThoai: string | null;
	diaChi: string | null;
	soBaoHiemYTe: string | null;
	tienSuBenhLy: string | null;
	/** Null khi hồ sơ còn chờ xác minh. */
	maNguoiBenh?: string | null;
	maTokenNguoiBenh?: string | null;
	/** CCCD the patient typed that another record already holds (last 4 digits shown), waiting for the clinic. */
	cccdChoDuyet?: string | null;
}

export interface NguoiGiamHo {
	hoTen: string;
	quanHe: QuanHeGiamHo;
	soDienThoai: string;
	cccd?: string | null;
	ngaySinh?: string | null;
}

export interface NguoiThanDaLuuResponse {
	id: number;
	hoTen: string;
	ngaySinh: string;
	gioiTinh: GioiTinh;
	cccd: string | null;
	soDienThoai: string;
	email: string | null;
	diaChi: string | null;
	soBaoHiemYTe: string | null;
	nguoiGiamHo: NguoiGiamHo | null;
	lanDungCuoi: string;
}

export interface LanDatGanNhat {
	idChuyenKhoa: number;
	tenChuyenKhoa: string;
	idBacSi: number;
	hoTenBacSi: string;
}

export interface ThongTinDatLichResponse {
	banThan: HoSoCuaToiResponse | null;
	emailTaiKhoan: string;
	nguoiThan: NguoiThanDaLuuResponse[];
	lanDatGanNhat: LanDatGanNhat | null;
	/** Lịch hẹn đặt gần nhất cho bản thân có khai BHYT */
	banThanCoBaoHiemYTeGanNhat: boolean;
	/** Id các người thân đã lưu mà lịch hẹn tài khoản đặt gần nhất cho họ có khai BHYT */
	nguoiThanCoBaoHiemYTeGanNhat: number[];
}

export interface LichSapToi {
	cuaToi: LichHenCuaToiResponse[];
	cuaNguoiKhac: LichHenCuaToiResponse[];
}

export interface SoLich {
	sapToiCuaToi: number;
	sapToiCuaNguoiKhac: number;
	lichSu: number;
	daKham: number;
}

export interface TrangCaNhanResponse {
	hoSo: HoSoCuaToiResponse | null;
	emailTaiKhoan: string;
	nguoiThan: NguoiThanDaLuuResponse[];
	lichSapToi: LichSapToi;
	lanKhamGanDay: LanKhamCuaToiResponse[];
	soLich: SoLich;
}

// ==========================================
// 4. BÁC SĨ & LỊCH LÀM VIỆC (DOCTOR SHIFTS & REQUESTS)
// ==========================================

export interface CaLamViecResponse {
	idLichLamViec: number;
	ngay: string;
	gioBatDau: string;
	gioKetThuc: string;
	soLuotToiDaMoiGio: number;
	thoiLuongLuotPhut: number;
	trangThai: TrangThaiLichLamViec;
	bacSi: BacSiTomTatResponse;
	tenChuyenKhoa: string;
	phongKham: PhongKhamTomTatResponse;
	tongSoLuot: number;
	soLuotDaDat: number;
	soLuotConTrong: number;
	// Email đăng nhập của bác sĩ: chỉ có ở lịch toàn viện của quản trị viên
	emailBacSi?: string | null;
}

export interface LichHenTrongCaResponse {
	id: number;
	maPhieuKham: string;
	soThuTu: number;
	gioKhamDuKien: string;
	gioBatDauKhung: string;
	gioKetThucKhung: string;
	trangThai: TrangThaiLichHen;
	hoTenBenhNhan: string;
	namSinhBenhNhan: number;
	gioiTinhBenhNhan: GioiTinh;
	soDienThoaiBenhNhan: string | null;
	lyDoKham: string;
	ketQuaKham: KetQuaKhamResponse | null;
	maLuotKham?: string | null;
}

export interface ChiTietCaLamViecResponse {
	caLamViec: CaLamViecResponse;
	danhSachLichHen: LichHenTrongCaResponse[];
}

export interface DanhGiaCuaBacSiResponse {
	id: number;
	soSao: number;
	nhanXet: string | null;
	ngayTao: string;
	hoTenBenhNhan: string;
	maPhieuKham: string;
}

export interface YeuCauDoiLichResponse {
	id: number;
	loaiYeuCau: LoaiYeuCauDoiLich;
	trangThai: TrangThaiYeuCau;
	lyDo: string;
	bacSi: BacSiTomTatResponse;
	ca: CaLamViecResponse;
	ngayMongMuon?: string | null;
	gioBatDauMongMuon?: string | null;
	gioKetThucMongMuon?: string | null;
	phongKhamMongMuon?: PhongKhamTomTatResponse | null;
	bacSiNhan?: BacSiTomTatResponse | null;
	ghiChuBacSiNhan?: string | null;
	ngayBacSiNhanPhanHoi?: string | null;
	maNhom?: string | null;
	ghiChuXuLy?: string | null;
	ngayGui: string;
	ngayXuLy?: string | null;
	/** Còn chờ nhưng ca (hoặc ca mong muốn) đã bắt đầu: không duyệt được nữa, chỉ còn từ chối. */
	quaHanDuyet: boolean;
}

export type TrangThaiHangDoi = 'CHO_KHAM' | 'DANG_KHAM' | 'VANG_MAT' | 'DA_KHAM';

export interface HangDoiLuot {
	trangThaiHangDoi: TrangThaiHangDoi;
	goiLuc: string | null;
	lichHen: LichHenCuaToiResponse;
}

export interface HangDoiCa {
	idLichLamViec: number;
	buoi: 'SANG' | 'CHIEU' | 'TOI';
	gioBatDau: string;
	gioKetThuc: string;
	phongKham:
		string | PhongKhamTomTatResponse | { id: number; tenPhong: string; tang?: string | null };
	soLuong: {
		tong: number;
		choKham: number;
		dangKham: number;
		vangMat: number;
		daKham: number;
	};
	cacIdDangKham: number[];
	idTiepTheo: number | null;
	cacLuot: HangDoiLuot[];
}

export interface HangDoiResponse {
	ngay: string;
	idCaHienTai: number | null;
	tinhLuc: string;
	cacCa: HangDoiCa[];
}

export interface DanhGiaTongQuanResponse {
	diemTrungBinh: number | null;
	soDanhGia: number;
	phanBo: Record<string, number>;
}

export interface LanSuaBenhAn {
	phienBan: number;
	ngaySua: string;
	bacSi: { id: number; hoTen: string };
	lyDo: string;
	cacTruongDoi: string[];
	truoc: KetQuaKhamResponse;
	sau: KetQuaKhamResponse;
}

export interface LichSuSuaBenhAnResponse {
	idLichHen: number;
	maTraCuu: string;
	phienBanHienTai: number;
	ngayGhiNhan: string;
	cacLanSua: LanSuaBenhAn[];
}

export interface TongQuanBacSiResponse {
	dangCho?: number;
	daKham?: number;
	diemDanhGia?: number | null;
	soDanhGia?: number;
	lichHenSapToi?: number;
	yeuCauChoXacNhan?: number;
	tinhLuc?: string;
	caHomNay: number;
	lichHenHomNay: number;
	soCaTuanNay: number;
	danhGiaTrungBinh: number | null;
	tongSoDanhGia: number;
}

// ==========================================
// 5. QUẢN TRỊ VIÊN (ADMIN RESPONSES)
// ==========================================

export interface TongQuanQuanTriResponse {
	bacSiDangCongTac?: number;
	benhNhanDaDangKy?: number;
	luotDatTrongThang?: number;
	tinhLuc?: string;
	tongLichHenHomNay: number;
	tongCaLamViecHomNay: number;
	yeuCauDoiLichChoDuyet: number;
	hoSoChoXacMinh: number;
}

export interface HoSoBenhNhanQuanTriResponse {
	id: number;
	maNguoiBenh?: string | null;
	hoTen: string | null;
	ngaySinh: string | null;
	gioiTinh: GioiTinh | null;
	cccd: string | null;
	cccdChe?: string | null;
	soDienThoai: string | null;
	diaChi: string | null;
	soBaoHiemYTe: string | null;
	trangThaiLienKet: TrangThaiLienKet;
	ngayTao: string;
	soLichHen?: number;
	coTaiKhoan?: boolean;
}

/** 1 hồ sơ trong yêu cầu gộp hồ sơ trùng CCCD. */
export interface HoSoTrongYeuCauGop {
	id: number;
	maNguoiBenh: string;
	hoTen: string;
	ngaySinh: string | null;
	soDienThoai: string;
	soLichHen: number;
	taiKhoan: {
		id: number;
		hoTen: string | null;
		email: string;
		soDienThoai: string | null;
	} | null;
}

/**
 * Yêu cầu gộp 2 hồ sơ trùng CCCD (2 hồ sơ thuộc 2 tài khoản khác nhau) chờ quản trị viên duyệt.
 * hoSoGiu đang giữ số CCCD và ở lại; hoSoBiGop bị gộp vào, tài khoản của nó không còn hồ sơ.
 */
export interface YeuCauGopHoSoResponse {
	id: number;
	/** Chỉ còn 4 số cuối. */
	cccd: string;
	/** TAI_KHOAN: the patient typed the CCCD on their own profile (unverified) */
	loaiNguoiYeuCau: "BAC_SI" | "QUAN_TRI_VIEN" | "TAI_KHOAN";
	hoTenNguoiYeuCau: string | null;
	ngayTao: string;
	hoSoGiu: HoSoTrongYeuCauGop;
	hoSoBiGop: HoSoTrongYeuCauGop | null;
}

export interface ChiTietHoSoBenhNhanResponse {
	hoSo: HoSoBenhNhanQuanTriResponse;
	lichSuKham: LanKhamCuaToiResponse[];
}

/** Follow-up of a 1–2 star review; a review nobody has touched is `CHUA_XU_LY`. */
export type TrangThaiTheoDoiDanhGia = "CHUA_XU_LY" | "DA_LIEN_HE" | "DA_XU_LY";

/** An admin action on a review, as kept in its history. */
export type HanhDongDanhGia = "AN" | "HIEN_LAI" | "THEO_DOI";

/** The admin who performed an action. */
export interface QuanTriThucHien {
	id: number;
	hoTen: string;
}

/** One review in the admin list; `id` is the appointment id. */
export interface DanhGiaQuanTriResponse {
	id: number;
	soSao: number;
	nhanXet: string | null;
	ngayTao: string;
	/** Equals `ngayTao` until the patient edits the review. */
	ngayCapNhat: string;
	maTraCuu: string;
	ngayKham: string;
	idHoSoBenhNhan: number;
	tenBenhNhan: string;
	idBacSi: number;
	tenBacSi: string;
	/** Localised by Accept-Language. */
	tenChuyenKhoa: string;
	/** Reason, time and admin are set only while hidden. */
	kiemDuyet: {
		daAn: boolean;
		lyDo: string | null;
		luc: string | null;
		quanTri: QuanTriThucHien | null;
	};
	/** Null for 3–5 star reviews. `ghiChu` is internal: never shown to the patient or doctor. */
	theoDoi: {
		trangThai: TrangThaiTheoDoiDanhGia;
		ghiChu: string | null;
		luc: string | null;
		quanTri: QuanTriThucHien | null;
	} | null;
}

/** Body of hide and unhide; the reason is required and kept in the history. */
export interface LyDoKiemDuyetDanhGiaRequest {
	lyDo: string;
}

/** Body of the follow-up save; an empty note clears it. */
export interface TheoDoiDanhGiaRequest {
	trangThai: TrangThaiTheoDoiDanhGia;
	ghiChu?: string | null;
}

/**
 * One admin action on a review, newest first. AN / HIEN_LAI: `lyDo` is the reason. THEO_DOI:
 * `giaTriTruoc`/`giaTriSau` are the statuses before and after, `lyDo` the note as saved.
 */
export interface LichSuDanhGiaResponse {
	id: number;
	hanhDong: HanhDongDanhGia;
	lyDo: string | null;
	giaTriTruoc: string | null;
	giaTriSau: string | null;
	ngayTao: string;
	quanTri: QuanTriThucHien;
}

/** Admin review summary for the current filters, ignoring the star filter. */
export interface TongQuanDanhGiaQuanTriResponse {
	diemTrungBinh: number | null;
	soDanhGia: number;
	/** Always holds keys "1".."5". */
	phanBo: Record<string, number>;
	/** Reviews of 1–2 stars. */
	soDanhGiaThap: number;
	/** Hidden reviews. */
	soDaAn: number;
	/** 1–2 star reviews whose follow-up is still `CHUA_XU_LY`. */
	soChuaXuLy: number;
}

// ==========================================
// 6. REQUEST DTOs (CÁC DTO YÊU CẦU)
// ==========================================

export interface BenhNhanRequest {
	hoTen: string;
	ngaySinh: string; // ISO date 'YYYY-MM-DD'
	gioiTinh: GioiTinh;
	soDienThoai: string;
	email?: string | null;
	coBaoHiemYTe?: boolean;
	diaChi?: string | null;
}

export interface NguoiGiamHoRequest {
	hoTen: string;
	quanHe: QuanHeGiamHo;
	soDienThoai: string;
	ngaySinh?: string | null;
}

export interface DatLichRequest {
	idLichLamViec?: number | null;
	idChuyenKhoa?: number | null;
	gioBatDauKhung: string; // ISO LocalDateTime 'YYYY-MM-DDTHH:mm:ss'
	lyDoKham: string;
	benhNhan: BenhNhanRequest;
	nguoiGiamHo?: NguoiGiamHoRequest | null;
	datChoBanThan?: boolean | null;
	luuNguoiThan?: boolean | null;
}

export interface DoiLichRequest {
	idLichLamViec?: number;
	idChuyenKhoa?: number;
	gioBatDauKhung: string;
}

export interface HuyLichRequest {
	lyDo?: string;
}

export interface DanhGiaRequest {
	soSao: number;
	nhanXet?: string | null;
}

export interface HoSoCuaToiRequest {
	cccd?: string | null;
	hoTen?: string | null;
	ngaySinh?: string | null;
	gioiTinh?: GioiTinh | null;
	soDienThoai?: string | null;
	diaChi?: string | null;
	soBaoHiemYTe?: string | null;
	tienSuBenhLy?: string | null;
}

export interface TaoCaRequest {
	ngay: string;
	idBacSi: number;
	idPhongKham: number;
	gioBatDau: string;
	gioKetThuc: string;
	soLuotToiDaMoiGio: number;
	thoiLuongLuotPhut: number;
	/** cacThu: thứ ISO, 1 = thứ Hai … 7 = Chủ nhật. Không có denNgay = lặp đến hết khung xếp lịch. */
	lapLai?: { cacThu: number[]; denNgay?: string };
}

/** Kết quả xếp ca: các ca đã tạo và các ngày bị bỏ qua (ngày nghỉ, trùng lịch, quá giờ tuần). */
export interface KetQuaTaoCaResponse {
	daTao: CaLamViecResponse[];
	boQua: { ngay: string; lyDo: string }[];
}

export interface SuaCaRequest {
	idPhongKham: number;
	gioBatDau: string;
	gioKetThuc: string;
	soLuotToiDaMoiGio: number;
	thoiLuongLuotPhut: number;
}

export interface HuyCaRequest {
	lyDo: string;
}

export interface GuiYeuCauDoiLichRequest {
	idLichLamViec: number;
	loaiYeuCau: LoaiYeuCauDoiLich;
	lyDo: string;
	ngayMongMuon?: string;
	gioBatDauMongMuon?: string;
	gioKetThucMongMuon?: string;
	idPhongKhamMongMuon?: number;
	idBacSiNhan?: number;
}

export interface XuLyYeuCauRequest {
	ghiChu?: string | null;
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
	donThuoc?: DongThuocRequest[] | DonThuoc[];
	lyDoSua?: string;
	phienBan?: number;
}

export interface SuaHoSoBenhNhanRequest {
	cccd?: string | null;
	hoTen?: string | null;
	ngaySinh?: string | null;
	gioiTinh?: GioiTinh | null;
	soDienThoai?: string | null;
	diaChi?: string | null;
	soBaoHiemYTe?: string | null;
	tienSuBenhLy?: string | null;
}

export interface TuChoiLienKetRequest {
	lyDo: string;
}

// ==========================================
// 7. PARAMS DTOs (QUERY PARAMS)
// ==========================================

export interface GetNgayConChoParams {
	idChuyenKhoa?: number;
	idBacSi?: number;
	tuNgay?: string;
	denNgay?: string;
}

export interface GetLichHenParams {
	loc?: LocLichHen;
	cuaAi?: PhamViLichHen;
	phamVi?: PhamViLichHen;
	tuKhoa?: string;
	trang?: number;
	kichThuoc?: number;
}

export interface GetLichHenQuanTriParams {
	/** YYYY-MM-DD; mặc định hôm nay */
	tuNgay?: string;
	/** YYYY-MM-DD; mặc định tuNgay + 30, tối đa 366 ngày */
	denNgay?: string;
	idChuyenKhoa?: number;
	idBacSi?: number;
	idPhongKham?: number;
	/** Rỗng/không gửi = mọi trạng thái; service gửi dạng "A,B" */
	trangThai?: TrangThaiLichHen[];
	kenhDat?: KenhDatLich;
	canDoiLich?: boolean;
	canDoiChieu?: boolean;
	tuKhoa?: string;
	trang?: number;
	kichThuoc?: number;
}

export type DemLichHenQuanTriParams = Omit<GetLichHenQuanTriParams, "trangThai" | "trang" | "kichThuoc">;

/** Số lịch hẹn theo từng trạng thái (GET /quan-tri/lich-hen/dem-theo-trang-thai) */
export type SoLichHenTheoTrangThai = Partial<Record<TrangThaiLichHen, number>>;

/** Admin list row (backend LichHenTrongCaResponse, kemBacSi = true) */
export interface LichHenQuanTriResponse {
	id: number;
	maTraCuu: string;
	idLichLamViec: number;
	trangThai: TrangThaiLichHen;
	soThuTu: number;
	/** LocalDateTime "YYYY-MM-DDTHH:mm:ss" */
	gioKhamDuKien: string;
	gioBatDauKhung: string;
	gioKetThucKhung: string;
	bacSi: BacSiTomTatResponse | null;
	phongKham: PhongKhamTomTatResponse;
	lyDoKham: string | null;
	ngayDat: string;
	idHoSoBenhNhan: number;
	benhNhan: {
		hoTen: string;
		ngaySinh: string | null;
		tuoi: number | null;
		gioiTinh: GioiTinh;
		soDienThoai: string | null;
	};
	nguoiGiamHo: {
		hoTen: string;
		quanHe: QuanHeGiamHo;
		soDienThoai: string;
	} | null;
	doiChieu: {
		canDoiChieu: boolean;
		hoTenDaNhap: string | null;
		ngaySinhDaNhap: string | null;
		gioiTinhDaNhap: GioiTinh | null;
		hoTenGiamHoDaNhap: string | null;
	};
	lyDoHuy: string | null;
	canDoiLich: boolean;
	kenhDat: KenhDatLich;
	/** Tên theo ngôn ngữ của request */
	chuyenKhoa: { id: number; ten: string } | null;
	maLuotKham: string | null;
}

/** Chi tiết 1 lịch hẹn cho quản trị viên (backend LichHenQuanTriChiTietResponse) */
export interface LichHenQuanTriChiTietResponse {
	lichHen: LichHenQuanTriResponse;
	emailLienHe: string | null;
	taiKhoanDat: { id: number; hoTen: string; email: string } | null;
	ngonNgu: "VI" | "EN";
	quanTriHuyDoiDuoc: boolean;
	chuoiDoiLich: {
		id: number;
		maTraCuu: string;
		trangThai: TrangThaiLichHen;
		gioKhamDuKien: string;
		laLichNay: boolean;
	}[];
	lichSu: {
		thoiDiem: string;
		maTraCuu: string;
		suKien: SuKienLichHen;
		nguoiThucHien: {
			loai: LoaiNguoiThucHien;
			/** null khi loai = KHACH */
			idTaiKhoan: number | null;
			hoTen: string | null;
		};
		lyDo: string | null;
		maTraCuuLienQuan: string | null;
	}[];
}

/** Filters shared by the admin review list and its summary; dates are the review date, inclusive. */
export interface BoLocDanhGiaQuanTriParams {
	idBacSi?: number;
	idChuyenKhoa?: number;
	tuNgay?: string;
	denNgay?: string;
	tuKhoa?: string;
	/** true = hidden only, false = visible only. */
	daAn?: boolean;
	/** Implies 1–2 stars. */
	trangThaiTheoDoi?: TrangThaiTheoDoiDanhGia;
}

export type GetDanhGiaQuanTriParams = BoLocDanhGiaQuanTriParams & {
	/** Exact star levels; [1, 2] = low reviews. Empty = every level. */
	soSao?: number[];
	trang?: number;
	kichThuoc?: number;
};

// ==========================================
// 8. ĐẶT LỊCH & SỔ KHÁM BỔ SUNG (PATIENT & GUEST)
// ==========================================

export interface NguoiThanDaLuuRequest {
	hoTen: string;
	ngaySinh: string;
	gioiTinh: GioiTinh;
	soDienThoai: string;
	email?: string | null;
	soBaoHiemYTe?: string | null;
	diaChi?: string | null;
	nguoiGiamHo?: NguoiGiamHoRequest | null;
}

export interface QuyTacDatLichResponse {
	datTruocToiThieuPhut: number;
	soNgayDatTruocToiDa: number;
	huyDoiTruocToiThieuPhut: number;
	soLanDoiLichToiDa: number;
	/** Số lịch còn hiệu lực tối đa của 1 người khám trong 1 tuần (thứ Hai–Chủ nhật) */
	soLichHieuLucToiDaMoiHoSo: number;
}

export interface CapLaiLienKetRequest {
	/** Optional; omitted → the backend sends the most recently booked appointment for this phone. */
	maTraCuu?: string;
	/** Full contact phone used when booking (guardian's when there is one), 0 + 9 digits. */
	soDienThoai: string;
}

/** Where the ticket link was resent. Both are masked; null when the appointment has no such channel. */
export interface GuiLaiLienKetResponse {
	soDienThoaiDaGui: string | null;
	emailDaGui: string | null;
}

export interface TraCuuPhieuKhamTheoMaRequest {
	maTraCuu: string;
	bonSoCuoi: string;
}

export interface TraCuuPhieuKhamTheoMaResponse {
	maPhieuKham: string;
}

export interface SoKhamTomTatResponse {
	hoTenChe: string;
	namSinh: number;
	ngayKham: string;
	gioKham: string;
	bacSi: BacSiTomTatResponse;
	tenChuyenKhoa: string;
	phongKham: PhongKhamTomTatResponse | null;
}

export interface XacMinhSoKhamRequest {
	bonSoCuoi: string;
}

export interface SoKhamChiTietResponse {
	tomTat: SoKhamTomTatResponse;
	benhNhan: {
		hoTen: string;
		ngaySinh: string;
		gioiTinh: GioiTinh;
		cccdChe: string | null;
	};
	hoTenNguoiGiamHo: string | null;
	ketQua: KetQuaKhamResponse;
}

/** Tóm tắt hồ sơ người bệnh công khai (GET /api/booking/ho-so-nguoi-benh/{ma}). */
export interface HoSoNguoiBenhTomTatResponse {
	maNguoiBenh: string;
	maToken: string;
	lienKet: string;
	hoTenChe: string;
	namSinh: number | null;
	soLuotKham: number;
	ngayKhamGanNhat: string | null;
	/** Mã lượt khám của link sổ khám cũ vừa mở. */
	maLuotKhamChon: string | null;
	/** Tài khoản đang đăng nhập là chủ hồ sơ: xem đầy đủ không cần 4 số cuối SĐT. */
	laChuHoSo: boolean;
}

export interface XemHoSoNguoiBenhRequest {
	bonSoCuoi?: string;
}

export interface LuotKhamHoSoResponse {
	maLuotKham: string;
	maTraCuu: string;
	ngayKham: string;
	gioKham: string;
	bacSi: BacSiTomTatResponse;
	tenChuyenKhoa: string;
	phongKham: PhongKhamTomTatResponse | null;
	/** Họ tên như người đặt đã nhập ở lượt đó. */
	hoTenBenhNhan: string;
	hoTenNguoiGiamHo: string | null;
	ketQua: KetQuaKhamResponse | null;
}

/** Hồ sơ người bệnh đầy đủ (POST /api/booking/ho-so-nguoi-benh/{ma}/xem). */
export interface HoSoNguoiBenhResponse {
	tomTat: HoSoNguoiBenhTomTatResponse;
	benhNhan: {
		hoTen: string;
		ngaySinh: string | null;
		gioiTinh: GioiTinh | null;
		cccdChe: string | null;
	};
	luotKham: LuotKhamHoSoResponse[];
}

export interface GetKhungGioNhieuNgayParams {
	idBacSi: number;
	tuNgay?: string;
	denNgay?: string;
}

export interface GetNgayNghiParams {
	tuNgay?: string;
	denNgay?: string;
}

export interface GetLichSuKhamParams {
	cuaAi?: PhamViLichHen;
	trang?: number;
	kichThuoc?: number;
}

export interface GetLichHenCalendarParams {
	tuNgay: string;
	denNgay: string;
	cuaAi?: PhamViLichHen;
}

export interface XinNghiNhieuCaRequest {
	cacIdLichLamViec: number[];
	lyDo: string;
}

export type YeuCauNhuongCaResponse = YeuCauDoiLichResponse;

// ==========================================
// CÁC TYPES BỔ SUNG CHO QUẢN TRỊ VIÊN (QUAN_TRI_VIEN)
// ==========================================

export interface CauHinhDatLichResponse {
	soNgayDatTruocToiDa: number;
	gioDongDatLichTruocCa: number;
	choPhepDoiLichTruocGio: number;
	soLuotKhamToiDaMoiGio: number;
	thoiLuongKhamMacDinhPhut: number;
	tuDongHuyLichTrePhut?: number;
	apDungTu?: string;
	/** Số ngày tối đa được xếp ca trước; GET /api/booking/quan-tri/cau-hinh trả về. */
	soNgayXepTruocToiDa?: number;
}

export interface CapNhatCauHinhDatLichRequest {
	soNgayDatTruocToiDa?: number;
	gioDongDatLichTruocCa?: number;
	choPhepDoiLichTruocGio?: number;
	soLuotKhamToiDaMoiGio?: number;
	thoiLuongKhamMacDinhPhut?: number;
	tuDongHuyLichTrePhut?: number;
	ghiChu?: string;
}

export interface LichSuCauHinhDatLichResponse {
	id: number;
	nguoiThayDoi: string;
	thoiGian: string;
	ghiChu?: string | null;
	noiDungThayDoi: Record<string, { cu: unknown; moi: unknown }>;
}

export interface NgayNghiResponse {
  ngay: string;
  lyDo: string;
  nguoiTao?: string | null;
  ngayTao?: string | null;
  soCaBiHuy?: number;
}

export interface NgayNghiCongKhaiResponse {
	ngay: string;
	lyDo: string;
}

export interface KhaiBaoNgayNghiRequest {
	ngay: string;
	lyDo: string;
}

export interface XemTruocNgayNghiResponse {
	ngay: string;
	soCaBiHuy: number;
	soLichHenBiAnhHuong: number;
	danhSachCa: CaLamViecResponse[];
}

export interface LichSuCaLamViecResponse {
	id: number;
	idCa: number;
	hanhDong: 'TAO' | 'SUA' | 'HUY' | 'KHOI_PHUC';
	thoiGian: string;
	nguoiThucHien: string;
	chiTiet?: string | null;
}

export interface ThongKeGioLamBacSiResponse {
	idBacSi: number;
	maBacSi: string;
	hoTen: string;
	chuyenKhoa: string;
	tongSoGio: number;
	soCaLam: number;
	tuan: string;
}

export interface SaoChepLichRequest {
	tuNgayNguon: string;
	denNgayNguon: string;
	ngayBatDauDich: string;
	ghiDe?: boolean;
}

export interface XemTruocSaoChepLichResponse {
	soCaSeTao: number;
	soCaBiTrung: number;
	chiTietTrung?: string[];
}

export interface XemTruocNhapExcelResponse {
	tongSoDong: number;
	soDongHopLe: number;
	soDongLoi: number;
	danhSachLoi?: { dong: number; loi: string }[];
}

export interface GuiLichLamViecRequest {
	tuNgay: string;
	denNgay: string;
	idBacSi?: number;
	guiEmail?: boolean;
	guiThongBao?: boolean;
}

/**
 * POST /api/booking/quan-tri/lich-hen: mirrors the backend's QuanTriDatLichRequest.
 * Send exactly one of `idLichLamViec` (a named shift) or `idChuyenKhoa` (any doctor of the specialty).
 * `nguoiGiamHo` is required when the patient is under 18 on the exam date (else THIEU_NGUOI_GIAM_HO).
 * There is no note field: the backend stores only `lyDoKham`.
 */
export interface DatLichThayRequest {
	idLichLamViec?: number | null;
	idChuyenKhoa?: number | null;
	/** LocalDateTime "YYYY-MM-DDTHH:mm:ss": a slot's `gioBatDau` from /api/booking/khung-gio */
	gioBatDauKhung: string;
	benhNhan: BenhNhanRequest;
	nguoiGiamHo?: NguoiGiamHoRequest | null;
	/** Required, at most 500 characters */
	lyDoKham: string;
	ngonNgu?: 'VI' | 'EN';
}

/** Response of POST /api/booking/quan-tri/lich-hen (backend DatLichHotlineResponse). */
export interface DatLichHotlineResponse {
	idLichHen: number;
	phieuKham: DatLichResponse;
}

export interface DoiLichThayRequest {
	idLichLamViec: number;
	/** LocalDateTime "YYYY-MM-DDTHH:mm:ss" của khung giờ mới */
	gioBatDauKhung: string;
	lyDo: string;
}

export interface HuyLichThayRequest {
	lyDo: string;
}

export interface ThongKeBaoCaoResponse {
	tongLuotDat: number;
	tongLuotKham: number;
	tongLuotHuy: number;
	tyLeLapDayTrungBinh: number;
	doanhThuUocTinh?: number;
	theoChuyenKhoa: { idChuyenKhoa: number; tenChuyenKhoa: string; soLuot: number; tyLe: number }[];
	theoBacSi: { idBacSi: number; hoTen: string; soLuot: number; tyLeLapDay: number }[];
	theoThoiGian: { mocThoiGian: string; soLuotDat: number; soLuotKham: number }[];
}

export interface GetThongKeBaoCaoParams {
	tuNgay?: string;
	denNgay?: string;
	idChuyenKhoa?: number;
	idBacSi?: number;
	ky?: 'NGAY' | 'TUAN' | 'THANG' | 'NAM';
}
