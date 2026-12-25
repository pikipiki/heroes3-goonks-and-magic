import { BattleResultContainer } from '../../containers/battle/BattleResultContainer/BattleResultContainer'
import type { ReactNode } from 'react'
import type { BattleResultPageProps } from './BattleResultPage.types'

export function BattleResultPage({
  services: { state, titleId, confirm },
}: BattleResultPageProps): ReactNode {
  return (
    <BattleResultContainer state={state} titleId={titleId} confirm={confirm} />
  )
}
