export type RichBattleState = {
  mode: string
  turn: boolean
  round: number
  canAct: boolean
  canWait: boolean
  canRetreat: boolean
  heroHasSpellbook: boolean
  heroCanCast: boolean
  activeStack: number
  activeUnit: {
    stackId: number
    id: number
    name: string
    count: number
    enemy: boolean
    x: number
    y: number
    attack: number
    defense: number
    damageMin: number
    damageMax: number
    speed: number
    currentHealth: number
    maximumHealth: number
    shooter: boolean
    canHealOrBuff: boolean
    spellEffects: { name: string; turns: number }[]
  }
  battleUnits: (
    | {
        stackId: number
        id: number
        name: string
        count: number
        enemy: boolean
        x: number
        y: number
        attack: number
        defense: number
        damageMin: number
        damageMax: number
        speed: number
        currentHealth: number
        maximumHealth: number
        shooter: boolean
        canHealOrBuff: boolean
        spellEffects: { name: string; turns: number }[]
      }
    | {
        stackId: number
        id: number
        name: string
        count: number
        enemy: boolean
        x: number
        y: number
        canShootAt: boolean
        canMeleeAt: boolean
      }
  )[]
  battleCells: (
    | {
        hex: number
        x: number
        y: number
        reachable: boolean
        actionLabel: string
      }
    | {
        hex: number
        x: number
        y: number
        reachable: boolean
        actionLabel?: never
      }
  )[]
}

type RichBattleEnemy = Extract<
  RichBattleState['battleUnits'][number],
  { canShootAt: boolean }
>

export type DefaultRichBattleState = Omit<RichBattleState, 'battleUnits'> & {
  battleUnits: [RichBattleState['activeUnit'], RichBattleEnemy, RichBattleEnemy]
}
