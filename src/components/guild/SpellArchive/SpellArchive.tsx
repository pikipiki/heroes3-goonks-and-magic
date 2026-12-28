import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import { GamePicture } from '../../media/GamePicture/GamePicture'
import type { ReactNode } from 'react'
import type { SpellArchiveProps } from './SpellArchive.types'

export function SpellArchive({
  spells,
  selected,
  action,
  onChoose,
}: SpellArchiveProps): ReactNode {
  return (
    <Box className="mage-guild-archive">
      <Box className="mage-guild-spells">
        {spells.map((spell) => (
          <Button
            key={spell.id}
            type="button"
            className="ui-choice-tile"
            data-guild-spell={spell.id}
            aria-pressed={spell.id === selected.id}
            onClick={({ currentTarget }) => {
              onChoose(spell.id)
              currentTarget.focus({ preventScroll: true })
            }}
          >
            <GamePicture source={spell.picture} />
            <Box component="span">{spell.name}</Box>
          </Button>
        ))}
      </Box>
      <Box className="mage-guild-detail" aria-live="polite">
        <Typography component="h3" variant="h3">
          {selected.name}
        </Typography>
        {selected.description && (
          <Typography component="p" variant="body2">
            {selected.description}
          </Typography>
        )}
        {action}
      </Box>
    </Box>
  )
}
