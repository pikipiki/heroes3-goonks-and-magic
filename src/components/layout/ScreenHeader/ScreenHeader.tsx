import {
  Box,
  Button,
  Toolbar,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { ScreenHeaderProps } from './ScreenHeader.types'

export function ScreenHeader({
  title,
  hint,
  closeLabel,
  className = '',
  onClose,
}: ScreenHeaderProps): ReactNode {
  return (
    <Toolbar
      component="header"
      variant="dense"
      disableGutters
      className={`ui-screen-header ${className}`.trim()}
    >
      <Box className="ui-heading">
        <Typography component="h1" variant="h1">
          {title}
        </Typography>
        <Typography component="p" variant="body2">
          {hint}
        </Typography>
      </Box>
      <Button
        type="button"
        className="ui-header-close-control ui-icon-button"
        aria-label={closeLabel}
        onClick={onClose}
      >
        ✕
      </Button>
    </Toolbar>
  )
}
