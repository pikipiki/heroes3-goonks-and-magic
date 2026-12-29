import type { BattlePressOptions } from './battle-presses.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { createHeroEquipment } from './hero-equipment.mjs'
import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type { MobileRecruitment } from './mobile-recruitment.types.mjs'
import type { MobileSheet } from './mobile-sheet.types.mjs'
import type { createOnlineLobby } from './online-lobby.mjs'
import type { createWeeklyRecruits } from './weekly-recruits.mjs'

export interface MobileButtonBindingsOptions {
  readonly root: HTMLElement
  readonly body: HTMLElement
  readonly navigation: HTMLElement
  readonly current: () => MobileEngineState
  readonly command: SendOrder
  readonly notify: (message: string) => void
  readonly battle: BattlePressOptions
  readonly sheet: Pick<MobileSheet, 'open' | 'close' | 'currentKind'>
  readonly recruitment: MobileRecruitment
  readonly weeklyRecruits: Pick<ReturnType<typeof createWeeklyRecruits>, 'open'>
  readonly heroEquipment: Pick<
    ReturnType<typeof createHeroEquipment>,
    'showArmy' | 'showMobile'
  >
  readonly lobby: Pick<
    ReturnType<typeof createOnlineLobby>,
    'show' | 'openScenarios'
  >
  readonly openArmy: () => void
  readonly openTownBuildings: () => void
  readonly openMarketplace: () => void
  readonly openHeroExchange: () => void
  readonly openCommander: () => void
  readonly clearHeroFocus: () => void
  readonly forgetMove: () => void
  readonly resetView: () => void
  readonly zoomIn: () => void
  readonly zoomOut: () => void
  readonly changeTownView: () => void
  readonly refreshControls: () => void
}
