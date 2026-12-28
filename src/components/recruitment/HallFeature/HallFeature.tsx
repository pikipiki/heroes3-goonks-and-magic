import { Box, Typography } from '../../../components/material/components.mjs'
import { CreatureStats } from '../CreatureStats/CreatureStats'
import type { ReactNode } from 'react'
import type { HallFeatureProps } from './HallFeature.types'

export function HallFeature({
  name,
  priceHeading,
  priceLabel,
  price,
  stats,
}: HallFeatureProps): ReactNode {
  return (
    <Box className="hall-feature">
      <Box>
        <Box className="hall-feature-title">
          <Typography component="h3" variant="h3" title={name}>
            {name}
          </Typography>
          <Box
            component="span"
            className="hall-unit-price"
            aria-label={priceLabel}
          >
            <Box component="span">{priceHeading}</Box>
            {price}
          </Box>
        </Box>
        <CreatureStats stats={stats} />
      </Box>
    </Box>
  )
}
