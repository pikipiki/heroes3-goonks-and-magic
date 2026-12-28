import { Box, Typography } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { HeroCampaignEffectsProps } from './HeroCampaignEffects.types'

export function HeroCampaignEffects({
  title,
  effects,
}: HeroCampaignEffectsProps): ReactElement {
  return (
    <Box>
      <Typography component="h3" variant="h3">
        {title}
      </Typography>
      <Box component="ul" className="hero-campaign-effects">
        {effects.map((effect) => (
          <Box component="li" key={effect.key}>
            {effect.label}
          </Box>
        ))}
      </Box>
    </Box>
  )
}
