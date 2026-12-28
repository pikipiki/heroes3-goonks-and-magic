import {
  Button,
  IconButton,
  Toolbar,
  Typography,
} from '../../../components/material/components.mjs'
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
  closeFilled = false,
  children,
  onClose,
}: RailHeaderProps): ReactNode {
  const closeControl = {
    'aria-label': closeLabel,
    disabled: closeDisabled,
    onClick: onClose,
  }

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
      {closeFilled ? (
        <Button
          type="button"
          variant="contained"
          className="ui-button ui-header-close-control ui-icon-button"
          data-ui-variant="filled"
          {...closeControl}
        >
          ✕
        </Button>
      ) : (
        <IconButton
          type="button"
          className="ui-header-close-control ui-icon-button"
          {...closeControl}
        >
          ✕
        </IconButton>
      )}
      {action}
    </Toolbar>
  )
}
