import { Fragment } from 'react'

import { Box, Typography } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type {
  AbilityLinesProps,
  RecruitNarrativeProps,
} from './RecruitNarrative.types'

export function AbilityLines({ lines }: AbilityLinesProps): ReactElement {
  return (
    <ul>
      {lines.map((abilityLine) => (
        <li key={abilityLine.label}>
          {abilityLine.fragments.map((fragment, fragmentIndex) =>
            fragment.emphasis ? (
              <strong key={fragmentIndex}>{fragment.text}</strong>
            ) : (
              <Fragment key={fragmentIndex}>{fragment.text}</Fragment>
            ),
          )}
        </li>
      ))}
    </ul>
  )
}

export function RecruitNarrative({
  movementLabel,
  rangedLabel,
  description,
  abilityHeading,
  emptyAbilityLabel,
  abilities,
}: RecruitNarrativeProps): ReactElement {
  const hasAbilities = abilities.length > 0

  return (
    <Fragment>
      {movementLabel !== undefined && (
        <Box className="recruit-traits">
          <span>{movementLabel}</span>
          {rangedLabel !== undefined && <span>{rangedLabel}</span>}
        </Box>
      )}
      {description !== undefined && (
        <Typography component="p" variant="body2">
          {description}
        </Typography>
      )}
      {hasAbilities ? (
        <Box component="section" className="creature-abilities">
          <Typography component="h4" variant="h3">
            {abilityHeading}
          </Typography>
          <AbilityLines lines={abilities} />
        </Box>
      ) : (
        <Typography
          component="p"
          variant="body2"
          className="creature-no-abilities"
        >
          {emptyAbilityLabel}
        </Typography>
      )}
    </Fragment>
  )
}
