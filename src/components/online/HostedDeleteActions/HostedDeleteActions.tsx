import { Box } from '../../../ui/components.mjs'
import { NativeActionButton } from '../../../ui/runtime.mjs'

import type { ReactNode } from 'react'
import type { HostedDeleteActionsProps } from './HostedDeleteActions.types'

export function HostedDeleteActions({
  cancelLabel,
  confirmLabel,
  busy,
  onCancel,
  onConfirm,
}: HostedDeleteActionsProps): ReactNode {
  return (
    <Box className="hosted-match-actions">
      <NativeActionButton
        type="button"
        variant="outlined"
        data-mui-component="Button"
        data-delete-cancel
        data-native-click
        autoFocus
        disabled={busy}
        onClick={onCancel}
      >
        {cancelLabel}
      </NativeActionButton>
      <NativeActionButton
        type="button"
        variant="outlined"
        data-mui-component="Button"
        data-delete-confirm
        data-native-click
        className="hosted-delete"
        disabled={busy}
        onClick={onConfirm}
      >
        {confirmLabel}
      </NativeActionButton>
    </Box>
  )
}
