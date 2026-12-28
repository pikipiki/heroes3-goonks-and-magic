import { Box, Button } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { SpellReuseProps } from './SpellReuse.types'

export function SpellReuse({
  reuse,
  label,
  busy,
  pictureOf,
  onReuse,
}: SpellReuseProps): ReactNode {
  const { hint, spell } = reuse

  return (
    <Button
      type="button"
      className="ui-button"
      data-ui-variant="tonal"
      data-reuse
      title={hint}
      disabled={spell === null}
      aria-busy={busy}
      onClick={onReuse}
    >
      {spell ? (
        <>
          <Box
            component="img"
            className="last-spell-icon"
            decoding="sync"
            src={pictureOf(spell.id)}
            alt=""
          />
          <Box component="span">
            <Box component="strong">{spell.name}</Box>
            <Box component="small">{spell.cost}</Box>
          </Box>
        </>
      ) : (
        label
      )}
    </Button>
  )
}
