import { useId } from 'react'
import { Box, Button, Stack } from '../../../components/material/components.mjs'
import { DialogHeader } from '../../layout/DialogHeader/DialogHeader'
import { GameDialog } from '../../layout/GameDialog/GameDialog'
import './PickerDialog.css'
import type { ReactNode } from 'react'
import type { PickerDialogProps } from './PickerDialog.types'

export function PickerDialog({
  open,
  container,
  kind = 'map',
  labels,
  children,
  onClose,
  onClosed,
}: PickerDialogProps): ReactNode {
  const titleId = useId()

  return (
    <GameDialog
      open={open}
      container={container}
      labelledBy={titleId}
      surface={{
        className: 'lobby-picker picker-dialog',
        'data-kind': kind,
        'data-ui-app': 'heroes',
        'data-ui-screen': 'scenario-picker',
      }}
      onClose={onClose}
      onClosed={onClosed}
    >
      <DialogHeader
        title={labels.title}
        titleId={titleId}
        closeLabel={labels.close}
        onClose={onClose}
      />
      <Box className="lobby-picker-content">{children}</Box>
      <Stack component="footer" className="ui-action-dock">
        <Button
          type="button"
          className="ui-button back-button"
          data-ui-variant="tonal"
          onClick={onClose}
        >
          {labels.back}
        </Button>
      </Stack>
    </GameDialog>
  )
}
