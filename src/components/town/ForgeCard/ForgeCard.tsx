import { Box, Typography } from '../../../components/material/components.mjs'
import { StatGrid } from '../../layout/StatGrid/StatGrid'
import type { ReactNode } from 'react'
import type { ForgeCardProps } from './ForgeCard.types'

const GOLD_PICTURE = './web/h3-theme/resource-gold.png'

export function ForgeCard({
  machine,
  notes,
  statsTitle,
  stats,
  goldLabel,
  price,
  refusal,
}: ForgeCardProps): ReactNode {
  return (
    <Box component="section" className="service-description">
      <Typography component="h3" variant="h3">
        {machine}
      </Typography>
      {notes.map((note) => (
        <Typography key={note} component="p" variant="body2">
          {note}
        </Typography>
      ))}
      <StatGrid label={statsTitle} stats={stats} />
      <Box className="service-cost">
        <Box component="img" src={GOLD_PICTURE} alt={goldLabel} />
        <Box component="strong">{price}</Box>
      </Box>
      {refusal ? (
        <Typography component="p" variant="body2" role="status">
          {refusal}
        </Typography>
      ) : null}
    </Box>
  )
}
