import { buildingConstructionDisabled } from '../../../browser/building-construction-disabled.mts'
import { buildingPrerequisiteVariant } from '../../../browser/building-prerequisite-variant.mts'
import { buildingPrerequisitesVisible } from '../../../browser/building-prerequisites-visible.mts'
import { buildingPrerequisiteKey } from '../../../browser/building-prerequisite-key.mts'
import {
  Stack,
  Typography,
  Chip,
  Alert,
} from '../../../components/material/components.mjs'
import { HeroesPanel, ChoiceTile } from '../heroes-kit.mts'
import { useGameMessage, Picture, Cost, Action } from '../shared.js'
import type { ReactElement } from 'react'
import type { BuildingProjectProps } from './BuildingProject.types'

export function BuildingProject({
  building,
  iconURL,
  labels,
  onBuild,
  onSelect,
  selected = false,
}: BuildingProjectProps): ReactElement {
  const translate = useGameMessage()

  return (
    <HeroesPanel data-game-component="building">
      <Stack sx={{ gap: 1.5 }}>
        <ChoiceTile
          name={building.name}
          subtitle={building.subtitle}
          selected={selected}
          disabled={!onSelect}
          onClick={() => onSelect?.(building.id)}
        >
          <Picture src={building.image} size={80} />
        </ChoiceTile>
        <Typography>{building.description}</Typography>
        <Cost cost={building.cost} iconURL={iconURL} labels={labels} />
        {buildingPrerequisitesVisible(building.prerequisites?.length) && (
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
            {building.prerequisites?.map((entry) => (
              <Chip
                key={buildingPrerequisiteKey(entry.id, entry.name)}
                label={entry.name}
                variant={buildingPrerequisiteVariant(entry.met)}
              />
            ))}
          </Stack>
        )}
        {building.reason && <Alert severity="warning">{building.reason}</Alert>}
        <Action
          primary
          onClick={() => onBuild?.(building.id)}
          disabled={buildingConstructionDisabled(
            Boolean(onBuild),
            building.canBuild,
          )}
        >
          {translate('buildingDock.build')}
        </Action>
      </Stack>
    </HeroesPanel>
  )
}
