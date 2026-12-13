import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { ThongTinDatLichResponse } from "@/types/booking.type";
import type { AppointmentFormValues } from "../appointment.types";
import { isSameName } from "../appointment.utils";

interface HealthInsurancePrefillParams {
  // Thông tin đặt lịch của bệnh nhân đã đăng nhập; null với khách (không điền sẵn)
  bookingInfo: ThongTinDatLichResponse | null;
  accountName?: string;
  patientName: string;
  // Ngày sinh người khám (ngày sinh trẻ khi khám Nhi)
  dob: string;
  isMinor: boolean;
  prefillRound: number;
  hasHealthInsurance: boolean;
  setFormValues: Dispatch<SetStateAction<AppointmentFormValues>>;
}

/**
 * Người đang được đặt lịch, theo cùng quy tắc "đặt cho bản thân" lúc gửi: bản thân (người lớn trùng họ tên, và ngày
 * sinh nếu cả hai đã có), 1 người thân đã lưu trùng họ tên + ngày sinh, hoặc người khác. Kèm việc người đó có thẻ BHYT
 * trong hồ sơ hoặc lần đặt gần nhất có khai BHYT.
 */
function resolvePerson(
  info: ThongTinDatLichResponse,
  accountName: string | undefined,
  patientName: string,
  dob: string,
  isMinor: boolean,
) {
  const self = info.banThan;
  if (
    !isMinor &&
    isSameName(patientName, self?.hoTen ?? accountName) &&
    (!self?.ngaySinh || !dob || self.ngaySinh === dob)
  ) {
    return {
      key: "self",
      coBaoHiemYTe:
        Boolean(self?.soBaoHiemYTe) || Boolean(info.banThanCoBaoHiemYTeGanNhat),
    };
  }
  const relative = info.nguoiThan.find(
    (nguoiThan) =>
      isSameName(patientName, nguoiThan.hoTen) && (!dob || nguoiThan.ngaySinh === dob),
  );
  if (relative) {
    return {
      key: `nguoi-than:${relative.id}`,
      coBaoHiemYTe:
        Boolean(relative.soBaoHiemYTe) ||
        (info.nguoiThanCoBaoHiemYTeGanNhat ?? []).includes(relative.id),
    };
  }
  return { key: "khac", coBaoHiemYTe: false };
}

/**
 * Điền sẵn "Có thẻ BHYT" cho người đang được đặt lịch (bản thân / người thân đã lưu) khi họ có số thẻ trong hồ sơ hoặc
 * lần đặt gần nhất có khai BHYT. Tính lại khi đổi người và sau "Đặt lịch khác"; lựa chọn bấm tay được nhớ theo từng
 * người và luôn thắng.
 */
export function useHealthInsurancePrefill({
  bookingInfo,
  accountName,
  patientName,
  dob,
  isMinor,
  prefillRound,
  hasHealthInsurance,
  setFormValues,
}: HealthInsurancePrefillParams) {
  const person = bookingInfo
    ? resolvePerson(bookingInfo, accountName, patientName, dob, isMinor)
    : null;
  const personKey = person ? `${prefillRound}|${person.key}` : "";
  const suggested = person?.coBaoHiemYTe ?? false;
  const [manualChoices, setManualChoices] = useState<Record<string, boolean>>({});
  const manualChoice = personKey ? manualChoices[personKey] : undefined;

  useEffect(() => {
    if (!personKey) return;
    const value = manualChoice ?? suggested;
    setFormValues((previous) =>
      previous.hasHealthInsurance === value
        ? previous
        : { ...previous, hasHealthInsurance: value },
    );
  }, [personKey, manualChoice, suggested, setFormValues]);

  return {
    rememberManualChoice: (value: boolean) => {
      if (personKey) setManualChoices((previous) => ({ ...previous, [personKey]: value }));
    },
    preselected: Boolean(personKey) && manualChoice === undefined && suggested && hasHealthInsurance,
  };
}
