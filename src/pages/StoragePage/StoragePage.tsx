import { GAME_NAME } from '../../browser/game-storage.mjs'
import { StoragePageContainer } from '../../containers/storage/StoragePageContainer/StoragePageContainer'
import { useTranslation } from '../../hooks/useTranslation'
import {
  Box,
  Link,
  Toolbar,
  Typography,
} from '../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { StoragePageProps } from './StoragePage.types'

const GAME_ADDRESS = './game.html'

export function StoragePage({
  services: { state, actions, hostname },
}: StoragePageProps): ReactNode {
  const translate = useTranslation()

  return (
    <>
      <Toolbar
        component="header"
        variant="dense"
        disableGutters
        className="ui-screen-header"
      >
        <Typography component="h1" variant="h1">
          {GAME_NAME}
        </Typography>
        <Typography component="p" variant="body2">
          {translate('storage.onDevice')}
        </Typography>
      </Toolbar>
      <StoragePageContainer
        state={state}
        actions={actions}
        hostname={hostname}
      />
      <Box component="footer" className="ui-action-dock" data-ui-actions>
        <Link
          href={GAME_ADDRESS}
          color="inherit"
          underline="hover"
          className="storage-return ui-button"
          data-ui-variant="tonal"
        >
          {translate('storage.openGame')}
        </Link>
      </Box>
    </>
  )
}
