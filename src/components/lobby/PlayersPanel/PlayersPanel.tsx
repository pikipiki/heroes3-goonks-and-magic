import { Box, Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { PlayersPanelProps } from './PlayersPanel.types'

export function PlayersPanel({
  title,
  count,
  help,
  children,
}: PlayersPanelProps): ReactNode {
  return (
    <Box component="section" className="lobby-panel lobby-players">
      <Typography component="h2" variant="h2">
        <Box component="span">{title}</Box>
        <Box component="strong">{count}</Box>
      </Typography>
      <Box className="lobby-panel-body">
        <Typography component="p" variant="body2" className="lobby-help">
          {help}
        </Typography>
        <Box className="custom-player-towns">{children}</Box>
      </Box>
    </Box>
  )
}
