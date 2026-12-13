import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { useLanguage } from "@/shared/context/LanguageContext";

interface DiscardChangesDialogProps {
  isOpen: boolean;
  onKeep: () => void;
  onDiscard: () => void;
}

/** "Discard what you typed?" confirmation, driven by `useDiscardGuard`. Render it after the modal it guards. */
export function DiscardChangesDialog({ isOpen, onKeep, onDiscard }: DiscardChangesDialogProps) {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  return (
    <ConfirmDialog
      isOpen={isOpen}
      title={vi ? "Bỏ thông tin đã nhập?" : "Discard what you entered?"}
      message={
        vi
          ? "Biểu mẫu sẽ đóng và thông tin bạn vừa nhập sẽ không được lưu."
          : "The form will close and what you entered will not be saved."
      }
      confirmLabel={vi ? "Bỏ thông tin" : "Discard"}
      cancelLabel={vi ? "Tiếp tục nhập" : "Keep editing"}
      variant="danger"
      onConfirm={onDiscard}
      onCancel={onKeep}
    />
  );
}
