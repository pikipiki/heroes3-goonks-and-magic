import {
  IconButton,
  Toolbar,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { DialogHeaderProps } from './DialogHeader.types'

export function DialogHeader({
  title,
  titleId,
  titleRef,
  closeLabel,
  closeDisabled = false,
  closeAttributes = {},
  onClose,
}: DialogHeaderProps): ReactNode {
  return (
    <Toolbar
      component="header"
      variant="dense"
      disableGutters
      className="ui-screen-header"
    >
      <Typography
        component="h2"
        variant="h2"
        id={titleId}
        ref={titleRef ?? null}
      >
        {title}
      </Typography>
      <IconButton
        type="button"
        className="ui-header-close-control ui-icon-button"
        aria-label={closeLabel}
        disabled={closeDisabled}
        onClick={onClose}
        {...closeAttributes}
      >
        ✕
      </IconButton>
    </Toolbar>
  )
}
