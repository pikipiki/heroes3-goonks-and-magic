import { MenuButton } from '../../../components/menu/MenuButton/MenuButton'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { GameMenuScreenState } from '../../../browser/game-menu-state.types.mjs'
import type {
  MenuEntry,
  MenuNavigationContainerProps,
} from './MenuNavigationContainer.types'

const HOME_MODE = 'menu'
const SAVE = 'save'

function availableEntries({
  game,
  hostedMatches,
}: GameMenuScreenState): readonly MenuEntry[] {
  const isPlaying = Boolean(game.day)
  const canOpenMatches = hostedMatches && game.mode === HOME_MODE

  const entries: readonly (MenuEntry | null)[] = [
    canOpenMatches ? 'hosted-match' : null,
    'settings',
    game.cheatsAllowed === false ? null : 'cheats',
    isPlaying ? SAVE : null,
    'storage',
    isPlaying ? 'new-game' : null,
  ]

  return entries.filter((entry) => entry !== null)
}

export function MenuNavigationContainer({
  screen,
  actions,
  guardFocus,
}: MenuNavigationContainerProps): ReactNode {
  const translate = useTranslation()
  const { game, saving, returnedFrom } = screen
  const canSave = game.autosaveAllowed && !game.heroMoving && !saving

  return (
    <Box
      component="nav"
      ref={guardFocus}
      aria-label={translate('menu.sections')}
    >
      {availableEntries(screen).map((entry) =>
        entry === SAVE ? (
          <MenuButton
            key={entry}
            name={entry}
            label={translate('menu.save')}
            busy={saving}
            disabled={!canSave}
            buttonRef={guardFocus}
            onPress={actions.save}
          />
        ) : (
          <MenuButton
            key={entry}
            name={entry}
            label={translate(`menu.${entry}`)}
            className={entry === 'new-game' ? 'new-game-in-session' : undefined}
            focused={entry === returnedFrom}
            buttonRef={guardFocus}
            onPress={() => actions.show(entry)}
          />
        ),
      )}
    </Box>
  )
}
