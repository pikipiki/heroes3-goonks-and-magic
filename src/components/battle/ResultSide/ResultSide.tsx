import { plainGameText } from '../../../browser/game-text.mjs'
import {
  Box,
  Toolbar,
  Typography,
} from '../../../components/material/components.mjs'
import { LossRow } from '../LossRow/LossRow'
import type { ReactNode } from 'react'
import type { ResultSideProps } from './ResultSide.types'

const PORTRAIT_WIDTH = 58
const PORTRAIT_HEIGHT = 64

export function ResultSide({
  place,
  side: { name, losses = [] },
  labels,
}: ResultSideProps): ReactNode {
  return (
    <Box component="section">
      <Toolbar component="header" variant="dense" disableGutters>
        <Box
          component="canvas"
          width={PORTRAIT_WIDTH}
          height={PORTRAIT_HEIGHT}
          data-result-side={place}
        />
        <Typography component="h3" variant="h3">
          {plainGameText(name)}
        </Typography>
        <Box component="strong">{labels.outcome}</Box>
      </Toolbar>
      <Typography component="h4" variant="h3">
        {labels.losses}
      </Typography>
      <Box className="result-losses">
        {losses.map((loss) => (
          <LossRow key={loss.id} loss={loss} />
        ))}
        {losses.length === 0 && (
          <Typography component="p" variant="body2">
            {labels.noLosses}
          </Typography>
        )}
      </Box>
    </Box>
  )
}
