import type { DriveStep } from "driver.js";

function getHomeAppointmentsTarget(): HTMLElement {
  if (window.matchMedia("(max-width: 768px)").matches) {
    const menuToggle = document.querySelector<HTMLElement>(
      '[data-tour="home-menu-toggle"]',
    );
    if (menuToggle) return menuToggle;
  }

  const appointmentsLink = document.querySelector<HTMLElement>(
    '[data-tour="home-my-appointments"]',
  );
  if (!appointmentsLink) {
    throw new Error("The home appointments navigation target is missing.");
  }

  return appointmentsLink;
}

export const homeGuestTourSteps: DriveStep[] = [
  {
    element: '[data-tour="home-search"]',
    popover: {
      title: "Tìm kiếm nhanh",
      description:
        "Tìm kiếm nhanh bác sĩ, chuyên khoa hoặc dịch vụ khám tại đây.",
    },
  },
  {
    element: '[data-tour="home-specialties"]',
    popover: {
      title: "Danh sách chuyên khoa",
      description: "Chọn chuyên khoa phù hợp với nhu cầu thăm khám của bạn.",
    },
  },
  {
    element: '[data-tour="home-book-appointment"]',
    popover: {
      title: "Đặt lịch khám",
      description:
        "Bấm vào đây để bắt đầu đặt lịch hẹn trực tuyến nhanh chóng.",
    },
  },
  {
    element: getHomeAppointmentsTarget,
    popover: {
      title: "Lịch khám của tôi",
      description:
        "Truy cập mục Lịch khám của tôi trên thanh điều hướng để tra cứu và quản lý lịch khám đã đặt. Trên điện thoại, mở menu trước.",
    },
  },
  {
    element: '[data-tour="home-ai-chat"]',
    popover: {
      title: "Trợ lý AI",
      description:
        "Mô tả triệu chứng để được AI gợi ý chuyên khoa và bác sĩ phù hợp.",
      doneBtnText: "Hoàn tất",
    },
  },
];

export const appointmentBookingTourSteps: DriveStep[] = [
  {
    element: '[data-tour="appointment-specialty"]',
    popover: {
      title: "Chọn chuyên khoa",
      description: "Chọn chuyên khoa bạn muốn đăng ký khám.",
    },
  },
  {
    element: '[data-tour="appointment-doctors"]',
    popover: {
      title: "Chọn bác sĩ",
      description: "Xem thông tin, lịch làm việc và chọn bác sĩ mong muốn.",
    },
  },
  {
    element: '[data-tour="appointment-date"]',
    popover: {
      title: "Chọn ngày và giờ khám",
      description: "Chọn ngày và khung giờ còn trống phù hợp.",
    },
  },
  {
    element: '[data-tour="appointment-patient-info"]',
    popover: {
      title: "Thông tin người đến khám",
      description: "Điền thông tin cá nhân của người đến khám bệnh.",
    },
  },
  {
    element: '[data-tour="appointment-confirm"]',
    popover: {
      title: "Triệu chứng và xác nhận",
      description:
        "Nhập ngắn gọn tình trạng sức khỏe vào ô Triệu chứng / Ghi chú, sau đó bấm Xác nhận để hoàn tất đặt lịch.",
      doneBtnText: "Hoàn tất",
    },
  },
];
