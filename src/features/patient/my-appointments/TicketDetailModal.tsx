import { useState } from "react";
import { Modal } from "antd";
import { Check, Copy, ExternalLink } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { AppointmentTicketView } from "@/features/patient/appointment/AppointmentTicketPage";
import styles from "./TicketDetailModal.module.css";

type TicketDetailModalProps = {
  maPhieuKham: string;
  /** Ticket link from the owner-scoped My appointments list; built from the code when absent. */
  linkPhieuKham?: string;
  onClose: () => void;
  /** After a reschedule inside the modal: the new ticket code. */
  onChangeTicket: (maPhieuKham: string) => void;
};

/**
 * "Chi tiết" on My appointments: the same ticket component as /phieu-kham/<ma>, plus that
 * appointment's ticket link so a signed-in patient never has to search their email for it.
 */
export function TicketDetailModal({
  maPhieuKham,
  linkPhieuKham,
  onClose,
  onChangeTicket,
}: TicketDetailModalProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const link =
    linkPhieuKham ||
    `${window.location.origin}/phieu-kham/${encodeURIComponent(maPhieuKham)}`;

  const handleCopy = async () => {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
    }
  };

  return (
    <Modal
      open
      onCancel={onClose}
      footer={null}
      width={680}
      centered
      destroyOnHidden
      className={styles.modal}
      title={vi ? "Phiếu khám" : "Appointment ticket"}
    >
      <div className={styles.linkBar}>
        <label htmlFor="ticket-link" className={styles.linkLabel}>
          {vi ? "Liên kết phiếu khám" : "Ticket link"}
        </label>
        <div className={styles.linkRow}>
          <input
            id="ticket-link"
            className={styles.linkInput}
            value={link}
            readOnly
            onFocus={(e) => e.currentTarget.select()}
          />
          <button type="button" className={styles.linkBtn} onClick={() => void handleCopy()}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? (vi ? "Đã sao chép" : "Copied") : vi ? "Sao chép" : "Copy"}
          </button>
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.linkBtnPrimary}
          >
            <ExternalLink size={14} aria-hidden="true" />
            {vi ? "Mở trang đầy đủ" : "Open full page"}
          </a>
        </div>
        <p className={styles.linkHint} aria-live="polite">
          {copyError
            ? vi
              ? "Trình duyệt chặn sao chép. Hãy chọn liên kết ở trên rồi sao chép thủ công."
              : "The browser blocked copying. Select the link above and copy it manually."
            : vi
              ? "Ai có liên kết này đều xem được phiếu khám. Chỉ chia sẻ với người đi khám cùng bạn."
              : "Anyone with this link can view the ticket. Share it only with people coming to the visit."}
        </p>
      </div>
      <AppointmentTicketView
        maPhieuKham={maPhieuKham}
        embedded
        onRescheduled={onChangeTicket}
      />
    </Modal>
  );
}
