import {
  Box,
  Paper,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { RecruitedCreatureProps } from './RecruitedCreature.types'

export function RecruitedCreature({
  name,
  facts,
  portrait,
}: RecruitedCreatureProps): ReactNode {
  return (
    <Paper component="article" variant="outlined">
      {portrait}
      <Box className="recruit-batch-facts">
        <Typography component="h3" variant="h3">
          {name}
        </Typography>
        <Typography component="p" variant="body2">
          {facts}
        </Typography>
      </Box>
    </Paper>
  )
}
