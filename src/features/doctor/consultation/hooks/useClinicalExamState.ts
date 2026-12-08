import { useCallback, useMemo, useState } from "react";
import type { DongThuocChiTiet, HoSoKhamResponse, Icd10Item } from "@/types/consultation.type";
import type { ExamFormSnapshot, ExamVitals } from "../examDraft.utils";

const vitalToString = (value: number | null | undefined) => (value ? String(value) : "");

/** The form values the server has saved for this visit (or the empty defaults). */
export function snapshotFromHoSo(hoSoKham: HoSoKhamResponse): ExamFormSnapshot {
  const { lichHen, ketQua } = hoSoKham;
  const sinhHieu = ketQua?.sinhHieu;
  return {
    lyDoKham: ketQua?.lyDoKham || lichHen.lyDoKham || "",
    khamLamSang: ketQua?.khamLamSang || "",
    chanDoan: ketQua?.chanDoan || "",
    chanDoanKemTheo: ketQua?.chanDoanKemTheo || "",
    ghiChu: ketQua?.ghiChu || "",
    ngayTaiKhamDeXuat: ketQua?.ngayTaiKhamDeXuat || "",
    lyDoSua: "",
    vitals: {
      mach: vitalToString(sinhHieu?.mach),
      nhietDo: vitalToString(sinhHieu?.nhietDo),
      huyetApTamThu: vitalToString(sinhHieu?.huyetApTamThu),
      huyetApTamTruong: vitalToString(sinhHieu?.huyetApTamTruong),
      nhipTho: vitalToString(sinhHieu?.nhipTho),
      canNang: vitalToString(sinhHieu?.canNang),
      chieuCao: vitalToString(sinhHieu?.chieuCao),
    },
    icdKeyword: ketQua?.icdChinh?.ma || ketQua?.maIcdChinh || "",
    selectedIcd: ketQua?.icdChinh || null,
    prescriptionRows: ketQua?.donThuoc || [],
  };
}

/**
 * Every exam-form value a draft covers. Initialised once from `initial` (a restored
 * draft) or the saved result; the page remounts the form when the saved version changes.
 */
export function useClinicalExamState(
  hoSoKham: HoSoKhamResponse,
  initial: ExamFormSnapshot | null,
) {
  const [start] = useState(() => initial ?? snapshotFromHoSo(hoSoKham));

  const [lyDoKham, setLyDoKham] = useState(start.lyDoKham);
  const [khamLamSang, setKhamLamSang] = useState(start.khamLamSang);
  const [chanDoan, setChanDoan] = useState(start.chanDoan);
  const [chanDoanKemTheo, setChanDoanKemTheo] = useState(start.chanDoanKemTheo);
  const [ghiChu, setGhiChu] = useState(start.ghiChu);
  const [ngayTaiKhamDeXuat, setNgayTaiKhamDeXuat] = useState(start.ngayTaiKhamDeXuat);
  const [lyDoSua, setLyDoSua] = useState(start.lyDoSua);
  const [vitals, setVitals] = useState<ExamVitals>(start.vitals);
  const [icdKeyword, setIcdKeyword] = useState(start.icdKeyword);
  const [selectedIcd, setSelectedIcd] = useState<Icd10Item | null>(start.selectedIcd);
  const [prescriptionRows, setPrescriptionRows] = useState<DongThuocChiTiet[]>(
    start.prescriptionRows,
  );

  const snapshot = useMemo<ExamFormSnapshot>(
    () => ({
      lyDoKham,
      khamLamSang,
      chanDoan,
      chanDoanKemTheo,
      ghiChu,
      ngayTaiKhamDeXuat,
      lyDoSua,
      vitals,
      icdKeyword,
      selectedIcd,
      prescriptionRows,
    }),
    [
      lyDoKham,
      khamLamSang,
      chanDoan,
      chanDoanKemTheo,
      ghiChu,
      ngayTaiKhamDeXuat,
      lyDoSua,
      vitals,
      icdKeyword,
      selectedIcd,
      prescriptionRows,
    ],
  );

  const applySnapshot = useCallback((s: ExamFormSnapshot) => {
    setLyDoKham(s.lyDoKham);
    setKhamLamSang(s.khamLamSang);
    setChanDoan(s.chanDoan);
    setChanDoanKemTheo(s.chanDoanKemTheo);
    setGhiChu(s.ghiChu);
    setNgayTaiKhamDeXuat(s.ngayTaiKhamDeXuat);
    setLyDoSua(s.lyDoSua);
    setVitals(s.vitals);
    setIcdKeyword(s.icdKeyword);
    setSelectedIcd(s.selectedIcd);
    setPrescriptionRows(s.prescriptionRows);
  }, []);

  return {
    ...snapshot,
    setLyDoKham,
    setKhamLamSang,
    setChanDoan,
    setChanDoanKemTheo,
    setGhiChu,
    setNgayTaiKhamDeXuat,
    setLyDoSua,
    setVitals,
    setIcdKeyword,
    setSelectedIcd,
    setPrescriptionRows,
    snapshot,
    applySnapshot,
  };
}
