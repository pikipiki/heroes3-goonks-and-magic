import { DialogHeader } from '../../../components/layout/DialogHeader/DialogHeader'
import { GameDialog } from '../../../components/layout/GameDialog/GameDialog'
import { MenuReturn } from '../../../components/menu/MenuReturn/MenuReturn'
import { useLanguage } from '../../../hooks/useLanguage'
import { useSource } from '../../../hooks/useSource'
import { useTitleFocus } from '../../../hooks/useTitleFocus'
import { useTranslation } from '../../../hooks/useTranslation'
import { Typography } from '../../../components/material/components.mjs'
import { autosaveText, statusText } from '../../../utils/gameMenuTexts'
import { MenuNavigationContainer } from '../MenuNavigationContainer/MenuNavigationContainer'
import { MenuPageContainer } from '../MenuPageContainer/MenuPageContainer'
import { OnlineTurnContainer } from '../OnlineTurnContainer/OnlineTurnContainer'
import type { ReactNode } from 'react'
import type { MenuPage } from '../../../browser/game-menu-state.types.mjs'
import type { GameMenuContainerProps } from './GameMenuContainer.types'

const TITLE_ID = 'game-menu-title'

const PAGES_WITHOUT_RETURN: readonly MenuPage[] = ['home', 'cheats', 'new-game']

export function GameMenuContainer({
  root,
  state,
  actions,
  pictures,
  hostname,
}: GameMenuContainerProps): ReactNode {
  const screen = useSource(state)
  const translate = useTranslation()
  const language = useLanguage()
  const { titleRef, guardFocus } = useTitleFocus()
  const { page } = screen

  return (
    <>
      <OnlineTurnContainer screen={screen} />
      <GameDialog
        open={screen.open}
        container={root}
        labelledBy={TITLE_ID}
        isolated
        surface={{
          id: 'game-menu',
          open: 'open',
          'data-page': page,
          'data-ui-app': 'heroes',
          'data-ui-screen': 'game-menu',
        }}
        onClose={actions.close}
      >
        <DialogHeader
          title={translate(`menu.${page}`)}
          titleId={TITLE_ID}
          titleRef={titleRef}
          closeLabel={translate('common.close')}
          closeAttributes={{ 'data-menu': 'close' }}
          onClose={actions.close}
        />
        <Typography
          component="p"
          variant="body2"
          className="autosave-status"
          aria-live="polite"
        >
          {autosaveText(screen.autosave, language)}
        </Typography>
        {page === 'home' && (
          <MenuNavigationContainer
            screen={screen}
            actions={actions}
            guardFocus={guardFocus}
          />
        )}
        <MenuPageContainer
          screen={screen}
          actions={actions}
          pictures={pictures}
          hostname={hostname}
          guardFocus={guardFocus}
        />
        {!PAGES_WITHOUT_RETURN.includes(page) && (
          <MenuReturn
            barRef={guardFocus}
            label={translate('common.back')}
            onReturn={actions.back}
          />
        )}
        <Typography
          component="p"
          variant="body2"
          className="game-menu-status"
          role="status"
        >
          {statusText(screen.status, language)}
        </Typography>
      </GameDialog>
    </>
  )
}
