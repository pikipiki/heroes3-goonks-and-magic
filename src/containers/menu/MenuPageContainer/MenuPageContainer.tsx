import { Box } from '../../../components/material/components.mjs'
import { CheatsContainer } from '../CheatsContainer/CheatsContainer'
import { NewGameContainer } from '../NewGameContainer/NewGameContainer'
import { SettingsContainer } from '../SettingsContainer/SettingsContainer'
import { StorageContainer } from '../StorageContainer/StorageContainer'
import { StorageHelpContainer } from '../StorageHelpContainer/StorageHelpContainer'
import type { ReactNode } from 'react'
import type {
  MenuPageContainerProps,
  PageContentProps,
} from './MenuPageContainer.types'

const HOME = 'home'
const HOSTED_MATCH = 'hosted-match'

function PageContent({ page, ...props }: PageContentProps): ReactNode {
  const { screen, actions } = props

  switch (page) {
    case 'settings':
      return <SettingsContainer {...props} />
    case 'cheats':
      return <CheatsContainer game={screen.game} onApply={actions.useCheat} />
    case 'storage':
      return <StorageContainer {...props} />
    case 'storage-help':
      return <StorageHelpContainer />
    case 'new-game':
      return (
        <NewGameContainer
          leaving={screen.leaving}
          onConfirm={actions.leaveGame}
        />
      )
  }
}

export function MenuPageContainer(props: MenuPageContainerProps): ReactNode {
  const { screen, actions } = props
  const { page } = screen
  const { mountHostedMatch } = actions

  if (page === HOSTED_MATCH) {
    return (
      <Box
        key={HOSTED_MATCH}
        ref={mountHostedMatch}
        className="game-menu-body"
        data-view={HOSTED_MATCH}
      />
    )
  }

  if (page === HOME) {
    return <Box className="game-menu-body" />
  }

  return (
    <Box className="game-menu-body" data-view={page}>
      <PageContent {...props} page={page} />
    </Box>
  )
}
