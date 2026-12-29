import type { createActionFeedback } from './action-feedback.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { HomeScreen } from './home-screen.types.mjs'
import type { createLoadingState } from './loading-state.mjs'
import type { MenuLaunch } from './menu-launch.mjs'
import type { MobileCombatOrders } from './mobile-combat-orders.types.mjs'
import type { createMapPan } from './mobile-motion.mjs'
import type { MobileMountState } from './mobile-mount-state.types.mjs'
import type { MobilePointer } from './mobile-pointer.types.mjs'
import type { protectTouchClicks } from './mobile-press.mjs'
import type { createNewBuilding } from './new-building.mjs'
import type {
  createHeroMoveWait,
  createConstructionWait,
} from './screen-orders.mjs'
import type { PanelMount } from './ui/panel-mount.mjs'

export interface MobileEngineControlOptions {
  readonly root: HTMLElement
  readonly model: MobileMountState
  readonly home: Pick<HomeScreen, 'showLaunch'>
  readonly highlightBuilding: (buildingId: number | null) => void
  readonly beginTransition: (previousMode: string) => void
  readonly currentSheet: () => string
  readonly closeSheet: () => void
  readonly renderBattlePanel: () => void
  readonly renderControls: () => void
  readonly notify: (message: string) => void
}

export interface MobileEngineControls {
  readonly feedback: ReturnType<typeof createActionFeedback>
  readonly loadingState: ReturnType<typeof createLoadingState>
  readonly launch: MenuLaunch
  readonly heroMove: ReturnType<typeof createHeroMoveWait>
  readonly construction: ReturnType<typeof createConstructionWait>
  readonly newBuilding: ReturnType<typeof createNewBuilding>
  readonly command: SendOrder
  readonly combatOrders: MobileCombatOrders
}

export interface MobileNativeInputOptions {
  readonly root: HTMLElement
  readonly toast: HTMLElement
  readonly toastMount: PanelMount
  readonly model: MobileMountState
  readonly currentSheet: () => string
  readonly refreshCombatOrders: () => void
}

export interface MobileNativeInput {
  readonly mobilePointer: MobilePointer
  readonly touches: ReturnType<typeof protectTouchClicks>
  readonly mapPan: ReturnType<typeof createMapPan>
  readonly notify: (message: string, duration?: number) => void
}
