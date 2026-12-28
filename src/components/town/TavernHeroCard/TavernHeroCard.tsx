import {
  Box,
  Button,
  Paper,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { TavernHeroCardProps } from './TavernHeroCard.types'

const PORTRAIT_WIDTH = 116
const PORTRAIT_HEIGHT = 128

export function TavernHeroCard({
  guest,
  canRecruit,
  equipmentLabel,
  equipmentOfLabel,
  recruitLabel,
  onInspect,
  onRecruit,
}: TavernHeroCardProps): ReactNode {
  const { place, name, description } = guest

  return (
    <Paper component="article" variant="outlined" className="tavern-hero">
      <Box className="tavern-identity">
        <Box
          component="canvas"
          width={PORTRAIT_WIDTH}
          height={PORTRAIT_HEIGHT}
          data-tavern-portrait={place}
          aria-hidden
        />
        <Box>
          <Typography component="h3" variant="h3">
            {name}
          </Typography>
          <Typography component="p" variant="body2">
            {description}
          </Typography>
        </Box>
      </Box>
      <Box className="tavern-actions">
        <Button
          type="button"
          variant="outlined"
          className="ui-button"
          data-ui-variant="tonal"
          aria-label={`${equipmentOfLabel} ${name}`}
          onClick={onInspect}
        >
          {equipmentLabel}
        </Button>
        <Button
          type="button"
          variant="contained"
          className="primary ui-button"
          data-ui-variant="filled"
          aria-label={`${recruitLabel} ${name}`}
          disabled={!canRecruit}
          onClick={onRecruit}
        >
          {recruitLabel}
        </Button>
      </Box>
    </Paper>
  )
}
