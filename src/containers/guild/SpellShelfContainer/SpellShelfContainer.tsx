import { SpellArchive } from '../../../components/guild/SpellArchive/SpellArchive'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { SpellsShelf } from '../../../utils/mageGuildView.types'
import type { SpellShelfContainerProps } from './SpellShelfContainer.types'

function needsAction({ canResearch, selected }: SpellsShelf): boolean {
  return canResearch || !selected.description
}

function ShelfContent({ shelf, actions }: SpellShelfContainerProps): ReactNode {
  const translate = useTranslation()

  if (shelf.kind === 'all') {
    return (
      <Box className="mage-guild-empty">
        <Button
          type="button"
          className="ui-button"
          data-ui-variant="tonal"
          onClick={() => actions.press(shelf.place)}
        >
          {translate('mageGuild.allSpells')}
        </Button>
      </Box>
    )
  }

  if (shelf.kind === 'empty') {
    return (
      <Typography component="p" variant="body2" className="mage-guild-empty">
        {translate(`mageGuild.${shelf.reason}`)}
      </Typography>
    )
  }

  return (
    <SpellArchive
      spells={shelf.spells}
      selected={shelf.selected}
      onChoose={actions.chooseSpell}
      action={
        needsAction(shelf) && (
          <Button
            type="button"
            className="ui-button"
            data-ui-variant="tonal"
            onClick={() => actions.press(shelf.place)}
          >
            {translate(
              shelf.canResearch ? 'mageGuild.research' : 'mageGuild.viewSpell',
            )}
          </Button>
        )
      }
    />
  )
}

export function SpellShelfContainer(
  props: SpellShelfContainerProps,
): ReactNode {
  const translate = useTranslation()

  return (
    <Box
      component="section"
      className="mage-guild-shelf"
      aria-label={`${translate('mageGuild.spellLevel')} ${props.level}`}
    >
      <ShelfContent {...props} />
    </Box>
  )
}
