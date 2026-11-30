import React from 'react';

import { ConfirmDialog } from '@/components/ui/confirm_dialog';
import { Strings } from '@/constants/strings';

interface Props {
  isOpen: boolean;
  categoryName: string;
  busy: boolean;
  errorMessage?: string;
  onCancel: () => void;
  onConfirm: () => void;
  body?: string;
}

export function BudgetDeleteConfirmSheet({
  isOpen,
  categoryName,
  busy,
  errorMessage,
  onCancel,
  onConfirm,
  body,
}: Props): React.ReactElement {
  return (
    <ConfirmDialog
      visible={isOpen}
      busy={busy}
      destructive
      trashIcon
      title={Strings.budgetRemoveConfirmTitle(categoryName)}
      body={body ?? Strings.budgetDeleteConfirmBody(categoryName)}
      confirmLabel={Strings.budgetDeleteConfirmConfirm}
      confirmLoadingLabel={Strings.budgetRemoveConfirmBusy}
      cancelLabel={Strings.budgetDeleteConfirmCancel}
      onConfirm={onConfirm}
      onCancel={onCancel}
      errorMessage={errorMessage}
    />
  );
}
