import { AlertTriangle } from "lucide-react";
import Modal from "./Modal";
import Button from "./Button";

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Action",
  message = "Are you sure you want to proceed? This action cannot be undone.",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  isLoading = false,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="flex gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-stone-600 dark:text-[#A69587]">{message}</p>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-3 border-t border-amber-900/10 pt-4 dark:border-white/10">
        <Button variant="secondary" size="md" onClick={onClose} disabled={isLoading}>
          {cancelLabel}
        </Button>
        <Button variant={variant} size="md" onClick={onConfirm} isLoading={isLoading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export default ConfirmDialog;
