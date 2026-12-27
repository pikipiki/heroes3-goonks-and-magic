export interface LastSpellState {
  readonly mode?: string
  readonly battleCamera?: {
    readonly kind?: string
    readonly sequence?: number | null
    readonly label?: unknown
  } | null
}

export interface LastSpellOptions {
  readonly inBattle?: boolean
}

export interface BattleLastSpell {
  update(state: LastSpellState, options?: LastSpellOptions): void
}
