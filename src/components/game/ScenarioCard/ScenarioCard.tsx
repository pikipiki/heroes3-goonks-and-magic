import {
  Stack,
  Typography,
  Chip,
  Card,
  CardActionArea,
  CardContent,
} from '../../../components/material/components.mjs'
import { useGameMessage, Picture, Heading } from '../shared.js'
import type { ReactElement } from 'react'
import type { ScenarioCardProps } from './ScenarioCard.types'

export function ScenarioCard({
  scenario,
  selected = false,
  onSelect,
}: ScenarioCardProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Card variant="outlined" data-game-component="scenario" className="gx-card">
      <CardActionArea
        onClick={() => onSelect?.(scenario.id)}
        disabled={!onSelect}
        aria-pressed={selected}
      >
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            sx={{ gap: 2, alignItems: 'center' }}
          >
            <Picture
              src={scenario.preview}
              alt={translate('preview.waiting')}
              size={112}
            />
            <Stack sx={[{ minWidth: 0 }, { gap: 1 }]}>
              <Heading>{scenario.name}</Heading>
              <Typography variant="body2">
                {scenario.size} · {scenario.players}{' '}
                {translate('gameComponents.players')}
              </Typography>
              <Typography variant="body2">{scenario.description}</Typography>
              {scenario.faction && (
                <Chip size="small" label={scenario.faction} />
              )}
            </Stack>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  )
}
