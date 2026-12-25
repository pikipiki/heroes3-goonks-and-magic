import { IconButton, Toolbar, Typography } from '../../../ui/components.mjs'
import type { ReactNode } from 'react'
import type { RailHeaderProps } from './RailHeader.types'

export function RailHeader({
  className = '',
  title,
  titleId,
  picture,
  action,
  closeLabel,
  closeDisabled = false,
  children,
  onClose,
}: RailHeaderProps): ReactNode {
  return (
    <Toolbar
      component="header"
      variant="dense"
      disableGutters
      className={`${className} ui-screen-header ui-rail-header`.trim()}
    >
      {picture}
      <Typography component="h2" variant="h2" id={titleId}>
        {title}
      </Typography>
      {children}
      <IconButton
        type="button"
        className="ui-header-close-control ui-icon-button"
        aria-label={closeLabel}
        disabled={closeDisabled}
        onClick={onClose}
      >
        ✕
      </IconButton>
      {action}
    </Toolbar>
  )
}
