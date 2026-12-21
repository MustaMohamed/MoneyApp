import { ConfirmDialog } from '@/components/ui/confirm_dialog';
import { Strings } from '@/constants/strings';

interface DeleteConfirmationDialogProps {
  visible: boolean;
  categoryName: string;
  busy: boolean;
  errorMessage: string | undefined;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmationDialog({
  visible,
  categoryName,
  busy,
  errorMessage,
  onConfirm,
  onCancel,
}: DeleteConfirmationDialogProps) {
  return (
    <ConfirmDialog
      visible={visible}
      destructive
      title={Strings.categoriesDeleteTitle}
      body={Strings.categoriesDeleteBody(categoryName)}
      confirmLabel={Strings.categoriesDeleteConfirm}
      cancelLabel={Strings.categoriesDeleteCancel}
      busy={busy}
      errorMessage={errorMessage}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
