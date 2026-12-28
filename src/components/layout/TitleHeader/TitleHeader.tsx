import {
  Toolbar,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { TitleHeaderProps } from './TitleHeader.types'

export function TitleHeader({ title, titleId }: TitleHeaderProps): ReactNode {
  return (
    <Toolbar
      component="header"
      variant="dense"
      disableGutters
      className="ui-screen-header"
    >
      <Typography component="h2" variant="h2" id={titleId}>
        {title}
      </Typography>
    </Toolbar>
  )
}
