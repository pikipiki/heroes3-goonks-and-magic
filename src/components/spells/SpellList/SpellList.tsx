import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import { SpellIcon } from '../SpellIcon/SpellIcon'
import type { ReactNode } from 'react'
import type { SpellListProps } from './SpellList.types'

export function SpellList({
  label,
  emptyLabel,
  spells,
  pictures,
  onChoose,
}: SpellListProps): ReactNode {
  return (
    <Box className="spell-list" role="group" aria-label={label}>
      {spells.map(({ id: spellId, rowKey, name, cost, enabled, selected }) => (
        <Button
          key={rowKey}
          type="button"
          className={`spell-row ui-choice-tile${enabled ? '' : ' is-unavailable'}`}
          data-spell={spellId}
          aria-pressed={selected}
          onClick={({ currentTarget }) => {
            onChoose(spellId)
            currentTarget.focus({ preventScroll: true })
          }}
        >
          <Box component="span" className="spell-symbol" aria-hidden>
            <SpellIcon spellId={spellId} pictures={pictures} />
          </Box>
          <Box component="strong">{name}</Box>
          <Box component="small">{cost}</Box>
        </Button>
      ))}
      {spells.length === 0 && (
        <Typography component="p" variant="body2">
          {emptyLabel}
        </Typography>
      )}
    </Box>
  )
}
