import { Box, Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { SetupPanelProps } from './SetupPanel.types'

export function SetupPanel({ title, children }: SetupPanelProps): ReactNode {
  return (
    <Box component="section" className="lobby-panel lobby-adventure">
      <Typography component="h2" variant="h2">
        {title}
      </Typography>
      <Box className="lobby-panel-body">{children}</Box>
    </Box>
  )
}
