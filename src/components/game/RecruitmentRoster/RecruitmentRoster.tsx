import { recruitmentCreatureDisabled } from '../../../browser/recruitment-creature-disabled.mts'
import { recruitmentRosterColumns } from '../../../browser/recruitment-roster-columns.mts'
import { FittedText } from '../FittedText/FittedText.js'
import {
  Box,
  Stack,
  Typography,
} from '../../../components/material/components.mjs'
import { HeroesPanel, ChoiceTile } from '../heroes-kit.mts'
import { useGameMessage, Picture, Cost, Empty } from '../shared.js'
import type { ReactElement } from 'react'
import type { RecruitmentRosterProps } from './RecruitmentRoster.types'
import type { RosterColumnStyle } from '../recruitment-battle.types'

function rosterColumnStyle(count: number): RosterColumnStyle {
  const columns = recruitmentRosterColumns(count)

  return { '--gx-forms': columns }
}

export function RecruitmentRoster({
  families,
  selected,
  onSelect,
  iconURL,
  labels,
  height = 400,
}: RecruitmentRosterProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Box className="gx-roster" sx={{ height }} data-game-component="roster">
      {families.length ? (
        families.map((family) => (
          <HeroesPanel key={family.id}>
            <Stack sx={{ gap: 1, height: '100%', minHeight: 0 }}>
              <Stack
                direction="row"
                sx={{ gap: 1, justifyContent: 'space-between' }}
              >
                <Typography
                  component="h3"
                  variant="body2"
                  sx={{ fontWeight: 600 }}
                >
                  {family.name}
                </Typography>
                <Typography variant="caption">
                  {family.stock} {translate('gameComponents.available')}
                </Typography>
              </Stack>
              <Box
                className="gx-roster-forms"
                style={rosterColumnStyle(family.creatures.length)}
              >
                {family.creatures.map((creature) => (
                  <ChoiceTile
                    key={creature.id}
                    name={<FittedText maxFont={11}>{creature.name}</FittedText>}
                    selected={selected === creature.id}
                    disabled={recruitmentCreatureDisabled(
                      Boolean(onSelect),
                      creature.disabled,
                    )}
                    onClick={() => onSelect?.(creature.id)}
                    subtitle={
                      !creature.available
                        ? translate('recruitment.lock')
                        : void 0
                    }
                  >
                    <Stack sx={{ gap: 1, alignItems: 'center' }}>
                      <Box className="gx-roster-art">
                        {creature.art || (
                          <Picture src={creature.image} size="100%" />
                        )}
                      </Box>
                      <Cost
                        cost={creature.cost}
                        iconURL={iconURL}
                        labels={labels}
                      />
                    </Stack>
                  </ChoiceTile>
                ))}
              </Box>
            </Stack>
          </HeroesPanel>
        ))
      ) : (
        <Empty />
      )}
    </Box>
  )
}
