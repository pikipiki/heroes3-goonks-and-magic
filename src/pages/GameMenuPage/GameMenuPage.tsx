import { GameMenuContainer } from '../../containers/menu/GameMenuContainer/GameMenuContainer'
import type { ReactNode } from 'react'
import type { GameMenuPageProps } from './GameMenuPage.types'

export function GameMenuPage({ services }: GameMenuPageProps): ReactNode {
  return <GameMenuContainer {...services} />
}
