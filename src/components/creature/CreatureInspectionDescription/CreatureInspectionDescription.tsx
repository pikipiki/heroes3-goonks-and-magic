import { Box, Typography } from '../../../components/material/components.mjs'
import { AbilityLines } from '../RecruitNarrative/RecruitNarrative'
import { CreatureStats } from '../CreatureStats/CreatureStats'

import type { ReactElement } from 'react'
import type { CreatureInspectionDescriptionProps } from './CreatureInspectionDescription.types'

export function CreatureInspectionDescription({
  rows,
  description,
  abilityHeading,
  emptyAbilityLabel,
  abilities,
  spells,
}: CreatureInspectionDescriptionProps): ReactElement {
  return (
    <>
      <Box className="creature-facts">
        <CreatureStats rows={rows} />
      </Box>
      <Box className="creature-narrative" data-creature-tab-content>
        <Typography
          component="p"
          variant="body2"
          className="creature-description"
        >
          {description}
        </Typography>
        <Box className="creature-inspection__abilities">
          {abilities.length > 0 ? (
            <section className="creature-abilities">
              <Typography component="h4" variant="h3">
                {abilityHeading}
              </Typography>
              <AbilityLines lines={abilities} />
            </section>
          ) : (
            <Typography
              component="p"
              variant="body2"
              className="creature-no-abilities"
            >
              {emptyAbilityLabel}
            </Typography>
          )}
          {spells !== null ? (
            <section className="creature-abilities">
              <Typography component="h4" variant="h3">
                {spells.heading}
              </Typography>
              <ul>
                {spells.effects.map((effect, position) => (
                  <li key={position}>{effect}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </Box>
      </Box>
    </>
  )
}
