import { creatureAbilityKey } from '../../../browser/creature-ability-key.mts'
import {
  Box,
  Stack,
  Typography,
  List,
  ListItem,
  ListItemText,
} from '../../../components/material/components.mjs'
import { StatGrid } from '../heroes-kit.mts'
import { useGameMessage, Picture, Heading } from '../shared.js'
import type { ReactElement } from 'react'
import type { CreatureDetailsProps } from './CreatureDetails.types'

export function CreatureDetails({
  creature,
  art: creatureArt,
  stats = [],
  abilities = [],
  count,
}: CreatureDetailsProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Stack data-game-component="details" sx={{ gap: 2 }}>
      <Box className="gx-creature-details">
        <Box className="gx-creature-art">
          {creatureArt || (
            <Picture src={creature.image} alt={creature.name} size="100%" />
          )}
        </Box>
        <Stack sx={{ gap: 1 }}>
          <Heading>{creature.name}</Heading>
          <StatGrid stats={stats} />
          {count != null && (
            <Typography variant="body2">
              {translate('gameComponents.creaturesInStack')} : {count}
            </Typography>
          )}
        </Stack>
      </Box>
      {creature.description && <Typography>{creature.description}</Typography>}
      {abilities.length > 0 && (
        <Stack sx={{ gap: 1 }}>
          <Heading>{translate('recruitment.abilities')}</Heading>
          <List disablePadding>
            {abilities.map((ability, index) => (
              <ListItem
                key={creatureAbilityKey(ability.id, index)}
                disableGutters
              >
                <ListItemText
                  primary={ability.name}
                  secondary={ability.description}
                  slotProps={{ secondary: { sx: { whiteSpace: 'normal' } } }}
                />
              </ListItem>
            ))}
          </List>
        </Stack>
      )}
    </Stack>
  )
}
