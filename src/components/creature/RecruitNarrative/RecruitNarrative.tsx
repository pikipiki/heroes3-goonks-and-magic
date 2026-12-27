import { Fragment } from 'react'

import { Box } from '../../../ui/components.mjs'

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
      {description !== undefined && <Box component="p">{description}</Box>}
      {hasAbilities ? (
        <Box component="section" className="creature-abilities">
          <h4>{abilityHeading}</h4>
          <AbilityLines lines={abilities} />
        </Box>
      ) : (
        <Box component="p" className="creature-no-abilities">
          {emptyAbilityLabel}
        </Box>
      )}
    </Fragment>
  )
}
