import { onlineOrders } from '../../../browser/engine/game-orders.mjs'
import { MenuActions } from '../../../components/home/MenuActions/MenuActions'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { MenuAction } from '../../../components/home/MenuActions/MenuActions.types'
import type { OnlineMenuContainerProps } from './OnlineMenuContainer.types'

const HOSTED_MARKER = { 'data-open-hosted-match': true }

export function OnlineMenuContainer({
  home: { launch, online },
  actions,
  onBack,
}: OnlineMenuContainerProps): ReactNode {
  const { send } = useScreenServices()
  const translate = useTranslation()

  function openDevice(): void {
    onlineOrders.open(send)
  }

  const device: MenuAction = {
    name: 'device',
    label: translate('home.hostDevice'),
    disabled: launch !== null,
    onChoose: openDevice,
  }
  const hosted: MenuAction = {
    name: 'hosted',
    label: translate('home.hostedServer'),
    attributes: HOSTED_MARKER,
    onChoose: actions.openHostedMatch,
  }
  const back: MenuAction = {
    name: 'back',
    label: translate('common.back'),
    tone: 'back',
    onChoose: onBack,
  }

  return (
    <MenuActions
      title={translate('home.online')}
      titleFocused
      actions={[
        ...(online.device ? [device] : []),
        ...(online.hosted ? [hosted] : []),
        back,
      ]}
    />
  )
}
