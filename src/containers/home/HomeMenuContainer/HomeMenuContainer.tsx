import { useState } from 'react'
import { MenuActions } from '../../../components/home/MenuActions/MenuActions'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { HomeChoicesContainer } from '../HomeChoicesContainer/HomeChoicesContainer'
import { OnlineMenuContainer } from '../OnlineMenuContainer/OnlineMenuContainer'
import type { ReactNode } from 'react'
import type {
  HomeMenuContainerProps,
  HomeView,
  HomeViewsProps,
} from './HomeMenuContainer.types'

function HomeViews({ home, actions }: HomeViewsProps): ReactNode {
  const [view, setView] = useState<HomeView>('home')

  return view === 'online' ? (
    <OnlineMenuContainer
      key="online"
      home={home}
      actions={actions}
      onBack={() => setView('returning')}
    />
  ) : (
    <HomeChoicesContainer
      key="home"
      home={home}
      returning={view === 'returning'}
      onOpenOnline={() => setView('online')}
    />
  )
}

export function HomeMenuContainer({
  state,
  actions,
}: HomeMenuContainerProps): ReactNode {
  const home = useSource(state)
  const translate = useTranslation()

  return home.connecting ? (
    <MenuActions
      title={translate('launch.opening')}
      hints={[translate('launch.preparing')]}
    />
  ) : (
    <HomeViews home={home} actions={actions} />
  )
}
