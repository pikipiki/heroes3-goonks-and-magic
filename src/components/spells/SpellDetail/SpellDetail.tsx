import {
  Box,
  Paper,
  Typography,
} from '../../../components/material/components.mjs'
import { SpellIcon } from '../SpellIcon/SpellIcon'
import type { ReactNode } from 'react'
import type { SpellDetailProps, SpellHeadingProps } from './SpellDetail.types'

function SpellHeading({ spell, pictures }: SpellHeadingProps): ReactNode {
  const { id: spellId, name, summary, target } = spell

  return (
    <Box className="spell-illumination">
      <Box component="span" className="spell-symbol" aria-hidden>
        <SpellIcon spellId={spellId} pictures={pictures} />
      </Box>
      <Box>
        <Typography component="h3" variant="h3">
          {name}
        </Typography>
        <Box component="small">{summary}</Box>
        {target && (
          <Typography
            component="p"
            variant="body2"
            className="spell-target"
            data-spell-target={target.kind}
          >
            <Box component="span" aria-hidden>
              {target.symbol}
            </Box>
            {` ${target.label}`}
          </Typography>
        )}
      </Box>
    </Box>
  )
}

export function SpellDetail({
  spell,
  emptyLabel,
  pictures,
}: SpellDetailProps): ReactNode {
  return (
    <Paper
      component="article"
      variant="outlined"
      className="spell-selection"
      aria-live="polite"
    >
      {spell && <SpellHeading spell={spell} pictures={pictures} />}
      <Typography component="p" variant="body2">
        {spell ? spell.description : emptyLabel}
      </Typography>
      {spell?.warning && (
        <Typography component="p" variant="body2" className="spell-warning">
          {spell.warning}
        </Typography>
      )}
    </Paper>
  )
}
