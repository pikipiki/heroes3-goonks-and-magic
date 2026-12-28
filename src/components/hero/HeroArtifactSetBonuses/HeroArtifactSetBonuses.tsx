import { Box, Typography } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { HeroArtifactSetBonusesProps } from './HeroArtifactSetBonuses.types'

export function HeroArtifactSetBonuses({
  currentTitle,
  emptyLabel,
  current,
  next,
}: HeroArtifactSetBonusesProps): ReactElement {
  const hasCurrent = current.length > 0

  return (
    <Box className="artifact-set-card__tiers">
      <section>
        <Typography variant="h3" component="h4">
          {currentTitle}
        </Typography>
        {hasCurrent ? (
          <Box component="ul">
            {current.map((effect): ReactElement => (
              <Box component="li" key={effect.key}>
                {effect.label}
              </Box>
            ))}
          </Box>
        ) : (
          <Typography variant="body2" component="p">
            {emptyLabel}
          </Typography>
        )}
      </section>
      {next !== undefined ? (
        <section>
          <Typography variant="h3" component="h4">
            {next.title}
          </Typography>
          <Box component="ul">
            {next.effects.map((effect): ReactElement => (
              <Box component="li" key={effect.key}>
                {effect.label}
              </Box>
            ))}
          </Box>
        </section>
      ) : null}
    </Box>
  )
}
