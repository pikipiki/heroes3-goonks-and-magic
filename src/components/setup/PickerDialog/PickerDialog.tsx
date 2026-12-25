import { useId } from 'react'
import {
  Box,
  Button,
  IconButton,
  Stack,
  Toolbar,
  Typography,
} from '../../../ui/components.mjs'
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
      <Toolbar
        component="header"
        variant="dense"
        disableGutters
        className="ui-screen-header"
      >
        <Typography component="h2" variant="h2" id={titleId}>
          {labels.title}
        </Typography>
        <IconButton
          type="button"
          className="ui-header-close-control ui-icon-button"
          aria-label={labels.close}
          onClick={onClose}
        >
          ✕
        </IconButton>
      </Toolbar>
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
