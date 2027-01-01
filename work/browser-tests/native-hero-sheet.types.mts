export interface BookSpell {
  readonly name: string
  readonly enabled: boolean
  readonly cost: number
}

export interface NativeSpellbook {
  readonly mana: number
  readonly spells?: readonly BookSpell[]
}
