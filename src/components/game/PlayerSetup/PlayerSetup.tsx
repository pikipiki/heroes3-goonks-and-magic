import { Box, Stack, Chip } from '../../../components/material/components.mjs'
import { HeroesPanel } from '../heroes-kit.mts'
import { useGameMessage, SelectField, Heading } from '../shared.js'
import type { ReactElement } from 'react'
import type { PlayerSetupProps } from './PlayerSetup.types'

export function PlayerSetup({
  players,
  factions,
  teams,
  onChange,
  readOnly = false,
}: PlayerSetupProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Stack data-game-component="players" sx={{ gap: 2 }}>
      {players.map((player) => (
        <HeroesPanel key={player.id}>
          <Stack sx={{ gap: 1.5 }}>
            <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
              <Box
                role="img"
                aria-label={player.name}
                sx={{
                  width: 24,
                  height: 24,
                  bgcolor: player.color,
                  border: '1px solid #edca84',
                }}
              />
              <Heading>{player.name}</Heading>
              <Chip
                size="small"
                label={
                  player.ready
                    ? translate('gameComponents.ready')
                    : translate('gameComponents.waiting')
                }
              />
            </Stack>
            <Box className="gx-form-grid">
              <SelectField
                label={translate('filters.faction') + ' \xB7 ' + player.name}
                value={player.faction}
                options={factions}
                disabled={readOnly || !onChange}
                onChange={(value) => onChange?.(player.id, { faction: value })}
              />
              <SelectField
                label={
                  translate('gameComponents.team') + ' \xB7 ' + player.name
                }
                value={player.team}
                options={teams}
                disabled={readOnly || !onChange}
                onChange={(value) => onChange?.(player.id, { team: value })}
              />
              <SelectField
                label={
                  translate('gameComponents.control') + ' \xB7 ' + player.name
                }
                value={player.control}
                options={[
                  { value: 'human', label: translate('gameComponents.human') },
                  { value: 'ai', label: translate('gameComponents.computer') },
                ]}
                disabled={readOnly || !onChange}
                onChange={(value) => onChange?.(player.id, { control: value })}
              />
            </Box>
          </Stack>
        </HeroesPanel>
      ))}
    </Stack>
  )
}
