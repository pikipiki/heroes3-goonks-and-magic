import type { VerticalGeometry } from './battle-vertical.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { FittedLayout, LayoutPoint } from './mobile-layout.mjs'
import type { MobilePointer } from './mobile-pointer.types.mjs'
import type { createNewBuilding } from './new-building.mjs'
import type { createHeroMoveWait } from './screen-orders.mjs'

export interface MobileSceneActionState {
  readonly mode: string
  readonly turn?: boolean
  readonly hasPath?: boolean
  readonly heroId?: number
  readonly battleCamera?: { readonly active?: boolean } | null
}

export interface MobileSceneActionsOptions {
  readonly current: () => MobileSceneActionState
  readonly getLayout: () => FittedLayout | null
  readonly getVertical: () => VerticalGeometry | null
  readonly getFocus: () => LayoutPoint | null
  readonly getSelected: () => LayoutPoint | null
  readonly select: (point: LayoutPoint | null) => void
  readonly focus: (point: LayoutPoint) => void
  readonly exploreBattle: (point: LayoutPoint) => void
  readonly townWhole: () => boolean
  readonly dualBattle: () => boolean
  readonly closeBattle: () => boolean
  readonly panMap: (right: number, down: number) => void
  readonly battleTap: (point: LayoutPoint) => void
  readonly building: Pick<ReturnType<typeof createNewBuilding>, 'pressScene'>
  readonly heroMove: Pick<
    ReturnType<typeof createHeroMoveWait>,
    'forget' | 'begin'
  >
  readonly pointer: Pick<MobilePointer, 'send' | 'hold'>
  readonly command: SendOrder
}

export interface MobileSceneActions {
  drag(distanceX: number, distanceY: number): void
  tapScene(local: LayoutPoint, held: boolean): void
}
