import { plainGameText } from '../../../browser/game-text.mjs'
import { Box, Paper } from '../../../components/material/components.mjs'
import { CreaturePortrait } from '../../media/CreaturePortrait/CreaturePortrait'
import type { ReactNode } from 'react'
import type { LossRowProps } from './LossRow.types'

export function LossRow({ loss }: LossRowProps): ReactNode {
  const creature = plainGameText(loss.name)

  return (
    <Paper component="article" variant="outlined">
      <CreaturePortrait
        creatureId={loss.id}
        creatureKey={loss.key}
        label={creature}
      />
      <Box component="span">{creature}</Box>
      <Box component="strong">{`−${loss.count}`}</Box>
    </Paper>
  )
}
