import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { ClearConfirmationProps } from './ClearConfirmation.types'

export function ClearConfirmation({
  question,
  promise,
  confirmLabel,
  cancelLabel,
  disabled,
  onConfirm,
  onCancel,
}: ClearConfirmationProps): ReactNode {
  return (
    <Box id="clear-confirm">
      <Typography component="p" variant="body2">
        <Box component="strong">{question}</Box>
        <br />
        {promise}
      </Typography>
      <Button
        type="button"
        className="ui-button"
        data-ui-variant="tonal"
        autoFocus
        disabled={disabled}
        onClick={onConfirm}
      >
        {confirmLabel}
      </Button>
      <Button
        type="button"
        id="cancel-clear"
        className="ui-button"
        data-ui-variant="tonal"
        disabled={disabled}
        onClick={onCancel}
      >
        {cancelLabel}
      </Button>
    </Box>
  )
}
