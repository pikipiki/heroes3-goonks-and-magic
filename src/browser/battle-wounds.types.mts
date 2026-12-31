import type { BattlePoint, BattleState } from './battle-state.mjs'
import type {
  UnitArea,
  VerticalProjection,
} from './battle-vertical-geometry.mjs'

export interface KnownStack {
  readonly place: BattlePoint
  readonly count: number
  readonly healthEach: number
  readonly health: number
}

export interface BattleWound {
  readonly stackId: number
  readonly place: BattlePoint
  readonly lost: number
  readonly damage: number
  readonly since: number
}

export interface ShownWound extends BattleWound {
  readonly share: number
}

export interface BattleWounds {
  readonly forget: () => void
  readonly follow: (state: BattleState, moment: number) => readonly ShownWound[]
}

export interface WoundField extends Pick<
  VerticalProjection,
  'project' | 'scale'
> {
  readonly units: readonly UnitArea[]
  readonly width: number
}
