import { Box, Toolbar, Typography } from '../../../ui/components.mjs'

import type { ReactNode } from 'react'
import type { HostedDeleteCopyProps } from './HostedDeleteCopy.types'

export function HostedDeleteCopy({
  title,
  gameName,
  explanation,
  actions,
}: HostedDeleteCopyProps): ReactNode {
  return (
    <>
      <Toolbar component="header" variant="dense" disableGutters>
        <Typography component="h2" variant="h2" id="hosted-delete-title">
          {title}
        </Typography>
      </Toolbar>
      <Box className="hosted-delete-body">
        <Typography component="p" variant="body2" data-delete-name>
          {gameName}
        </Typography>
        <Typography component="p" variant="body2" data-delete-help>
          {explanation}
        </Typography>
        {actions}
      </Box>
    </>
  )
}
