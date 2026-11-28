import React from 'react';

import { ConfirmDialog } from '@/components/ui/confirm_dialog';
import { Strings } from '@/constants/strings';

interface Props {
  isOpen: boolean;
  planName: string;
  busy: boolean;
  errorMessage?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SpendingPlanDeleteConfirmSheet({
  isOpen,
  planName,
  busy,
  errorMessage,
  onCancel,
  onConfirm,
}: Props): React.ReactElement {
  return (
    <ConfirmDialog
      visible={isOpen}
      busy={busy}
      destructive
      trashIcon
      title={Strings.budgetPlanDeleteConfirmTitle}
      body={Strings.budgetPlanDeleteConfirmBody(planName)}
      confirmLabel={Strings.budgetPlanDeleteConfirmConfirm}
      confirmLoadingLabel={Strings.budgetPlanDeleteConfirmBusy}
      cancelLabel={Strings.budgetPlanDeleteConfirmCancel}
      onConfirm={onConfirm}
      onCancel={onCancel}
      errorMessage={errorMessage}
    />
  );
}
