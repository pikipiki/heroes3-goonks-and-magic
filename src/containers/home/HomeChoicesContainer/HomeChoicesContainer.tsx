import { gameOrders } from '../../../browser/engine/game-orders.mjs'
import { orderCodes } from '../../../browser/engine/order-codes.mjs'
import { MenuActions } from '../../../components/home/MenuActions/MenuActions'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { MenuAction } from '../../../components/home/MenuActions/MenuActions.types'
import type { HomeChoicesContainerProps } from './HomeChoicesContainer.types'

const ONLINE_MARKER = { 'data-open-multiplayer': '' }

export function HomeChoicesContainer({
  home: { launch, online },
  returning,
  onOpenOnline,
}: HomeChoicesContainerProps): ReactNode {
  const { send } = useScreenServices()
  const translate = useTranslation()
  const opening = launch && !launch.failed ? launch.action : null

  function openNewGame(): void {
    gameOrders.openNewGame(send)
  }

  function openSavedGames(): void {
    gameOrders.openSavedGames(send)
  }

  function openCampaigns(): void {
    gameOrders.openCampaigns(send)
  }

  const choices: readonly MenuAction[] = [
    {
      name: 'new',
      label: translate('home.newGame'),
      tone: 'primary',
      busy: opening === orderCodes.openNewGame,
      onChoose: openNewGame,
    },
    {
      name: 'saves',
      label: translate('home.savedGames'),
      busy: opening === orderCodes.openSavedGames,
      onChoose: openSavedGames,
    },
    {
      name: 'campaigns',
      label: translate('home.campaigns'),
      busy: opening === orderCodes.openCampaigns,
      onChoose: openCampaigns,
    },
  ]
  const onlineChoice: MenuAction = {
    name: 'online',
    label: translate('home.online'),
    focused: returning,
    attributes: ONLINE_MARKER,
    onChoose: onOpenOnline,
  }

  return (
    <MenuActions
      title={translate('home.title')}
      hints={[translate('home.tagline'), translate('home.invitation')]}
      disabled={launch !== null}
      actions={
        online.device || online.hosted ? [...choices, onlineChoice] : choices
      }
    />
  )
}
