import { useId } from 'react'
import {
  Button,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '../../../components/material/components.mjs'
import { GameDialog } from '../../layout/GameDialog/GameDialog'
import type { ReactNode } from 'react'
import type { PromptDialogProps } from './PromptDialog.types'

export function PromptDialog({
  open,
  container,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: PromptDialogProps): ReactNode {
  const titleId = useId()

  return (
    <GameDialog
      open={open}
      container={container}
      labelledBy={titleId}
      fitted
      onClose={onCancel}
    >
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{message}</DialogContentText>
      </DialogContent>
      <DialogActions>
        {cancelLabel && <Button onClick={onCancel}>{cancelLabel}</Button>}
        <Button variant="contained" autoFocus onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </GameDialog>
  )
}
