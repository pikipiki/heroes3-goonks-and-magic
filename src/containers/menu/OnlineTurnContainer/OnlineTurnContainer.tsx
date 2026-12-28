import { useTranslation } from '../../../hooks/useTranslation'
import { Box, Portal } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { OnlineTurnContainerProps } from './OnlineTurnContainer.types'

const MAP_MODE = 'map'

export function OnlineTurnContainer({
  screen,
}: OnlineTurnContainerProps): ReactNode {
  const translate = useTranslation()
  const { game, mobileLayout } = screen

  const isOnlineMap = game.onlineGame && game.mode === MAP_MODE
  const isWaiting = isOnlineMap && !game.turn

  if (mobileLayout || !isWaiting) {
    return null
  }

  return (
    <Portal container={document.body}>
      <Box component="p" className="desktop-online-turn" role="status">
        {translate('menu.otherTurn')}
      </Box>
    </Portal>
  )
}
