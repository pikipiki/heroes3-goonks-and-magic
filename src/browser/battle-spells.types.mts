import type { BattleReliefView } from './battle-relief.types.mjs'
import type {
  BattleStrike,
  CastSpell,
} from './relief/contracts/spells.types.mjs'

export interface ShownMagic {
  readonly spell: CastSpell | undefined
  readonly strike: BattleStrike | undefined
}

export type SeenBattle = Pick<BattleReliefView, 'state' | 'sprites'>

export interface BattleSpells {
  readonly forget: () => void
  readonly follow: (view: SeenBattle) => ShownMagic
}
