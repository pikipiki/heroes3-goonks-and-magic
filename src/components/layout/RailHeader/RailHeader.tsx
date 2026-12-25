import { IconButton, Toolbar, Typography } from '../../../ui/components.mjs'
import type { ReactNode } from 'react'
import type { RailHeaderProps } from './RailHeader.types'

export function RailHeader({
  title,
  titleId,
  picture,
  closeLabel,
  onClose,
}: RailHeaderProps): ReactNode {
  return (
    <Toolbar
      component="header"
      variant="dense"
      disableGutters
      className="ui-screen-header ui-rail-header"
    >
      {picture}
      <Typography component="h2" variant="h2" id={titleId}>
        {title}
      </Typography>
      <IconButton
        type="button"
        className="ui-header-close-control ui-icon-button"
        aria-label={closeLabel}
        onClick={onClose}
      >
        ✕
      </IconButton>
    </Toolbar>
  )
}
