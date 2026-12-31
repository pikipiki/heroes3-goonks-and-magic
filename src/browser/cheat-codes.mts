export type CheatName =
  | 'resources'
  | 'movement'
  | 'reveal'
  | 'spells'
  | 'build'
  | 'level'
  | 'luck'
  | 'morale'

export type CheatObstacle = 'notReady' | 'disabled' | 'needsHero' | 'needsTown'

export interface CheatCode {
  readonly id: number
  readonly name: CheatName
  readonly code: string
  readonly target: 'player' | 'hero' | 'town'
}

export interface CheatState {
  readonly cheatReady?: boolean
  readonly cheatsAllowed?: boolean
  readonly heroName?: string
  readonly townName?: string
  readonly selectedTownName?: string
}

export const cheatCodes: readonly [
  CheatCode,
  CheatCode,
  CheatCode,
  CheatCode,
  CheatCode,
  CheatCode,
  CheatCode,
  CheatCode,
] = [
  { id: 0, name: 'resources', code: 'vcmiresources 100', target: 'player' },
  { id: 1, name: 'movement', code: 'vcmimove', target: 'hero' },
  { id: 2, name: 'reveal', code: 'vcmimap', target: 'player' },
  { id: 3, name: 'spells', code: 'vcmispells', target: 'hero' },
  { id: 4, name: 'build', code: 'vcmibuild', target: 'town' },
  { id: 5, name: 'level', code: 'vcmilevel 1', target: 'hero' },
  { id: 6, name: 'luck', code: 'vcmiluck', target: 'hero' },
  { id: 7, name: 'morale', code: 'vcmimorale', target: 'hero' },
]

export function cheatObstacle(
  { target }: Pick<CheatCode, 'target'>,
  state: CheatState,
): CheatObstacle | null {
  if (!state.cheatReady) {
    return 'notReady'
  }

  if (!state.cheatsAllowed) {
    return 'disabled'
  }

  if (target === 'hero' && !state.heroName) {
    return 'needsHero'
  }

  if (target === 'town' && !state.townName && !state.selectedTownName) {
    return 'needsTown'
  }

  return null
}
