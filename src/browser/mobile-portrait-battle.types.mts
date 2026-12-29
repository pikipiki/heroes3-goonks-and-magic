import type { createBattleDirector } from './battle-director.mjs'
import type { BattlePoint } from './battle-state.mjs'
import type { paintVerticalBattle } from './battle-vertical.mjs'
import type { createCanvasSizer } from './mobile-render.mjs'

export interface MobilePortraitBattle {
  readonly scene: HTMLCanvasElement
  readonly context: CanvasRenderingContext2D
  readonly size: ReturnType<typeof createCanvasSizer>
  readonly state: Parameters<typeof paintVerticalBattle>[3]
  readonly selected: BattlePoint | null
  readonly director: ReturnType<typeof createBattleDirector>
  readonly tracking?: Parameters<typeof paintVerticalBattle>[9]
}
