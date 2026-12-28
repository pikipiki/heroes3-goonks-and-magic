import {
  Box,
  IconButton,
  Toolbar,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { PanelHeaderProps } from './PanelHeader.types'

export function PanelHeader({
  title,
  titleId,
  closeLabel,
  closeDisabled = false,
  closeClassName = 'ui-icon-button',
  closeAttributes = {},
  onClose,
}: PanelHeaderProps): ReactNode {
  return (
    <Toolbar
      component="header"
      variant="dense"
      disableGutters
      className="ui-screen-header"
    >
      <Box className="ui-heading">
        <Typography component="h2" variant="h2" id={titleId}>
          {title}
        </Typography>
      </Box>
      <IconButton
        type="button"
        className={closeClassName}
        aria-label={closeLabel}
        disabled={closeDisabled}
        onClick={onClose}
        {...closeAttributes}
      >
        <Box component="span" aria-hidden>
          ✕
        </Box>
      </IconButton>
    </Toolbar>
  )
}
