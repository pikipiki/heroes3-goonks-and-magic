import type { SendOrder } from './engine/order-codes.mjs'
import type { SpellbookState } from './engine/spellbook-schema.mjs'
import type { StateSource, StateStore } from './engine/state-store.types.mjs'
import type {
  HeroIdentity,
  SpellMemory,
  UsedSpell,
} from './spell-memory.types.mjs'
import type {
  ShownSpell,
  SpellbookPages,
  SpellReuse,
} from './spell-reuse.types.mjs'

export interface RenewedRow {
  readonly spellId: number | null
  readonly version: number
}

export interface ShownVersions {
  readonly list: number
  readonly line: RenewedRow
  readonly buttons: number
}

export interface SpellbookScreenState {
  readonly book: SpellbookPages
  readonly selectedId: number | null
  readonly schoolIndex: number
  readonly combatSpells: boolean
  readonly previous: UsedSpell | null
  readonly reusing: boolean
  readonly versions: ShownVersions
}

export interface SpellbookActions {
  readonly chooseSpell: (spellId: number) => void
  readonly castSpell: () => void
  readonly reuseSpell: () => void
  readonly chooseSchool: (schoolIndex: number) => void
  readonly chooseContext: (combatSpells: boolean) => void
  readonly close: () => void
}

export interface SpellbookSession {
  readonly state: StateSource<SpellbookScreenState>
  readonly actions: SpellbookActions
  readonly settle: SpellMemory['settle']
  readonly receive: (book: SpellbookState, hero: HeroIdentity) => void
  readonly forget: () => void
}

export interface SpellbookFrame {
  readonly mode?: string
  readonly heroId?: number | null
  readonly heroName?: string | null
  readonly heroMana?: number
  readonly spellbook?: unknown
}

export interface OpenBook {
  book: SpellbookPages
  hero: HeroIdentity
  selectedId: number | null
  pressedId: number | null
  signature: string
}

export interface SpellbookControls {
  readonly opened: OpenBook
  readonly send: SendOrder
  readonly memory: SpellMemory
  readonly reuse: SpellReuse
  readonly cast: (spell: ShownSpell) => void
  readonly present: () => void
  readonly state: StateStore<SpellbookScreenState>
}
