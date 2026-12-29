import type {
  DefaultRichBattleState,
  RichBattleState,
} from './mobile-battle-fixtures.types.mts'

export function buildRichBattleState(
  overrides?: undefined,
): DefaultRichBattleState

export function buildRichBattleState(
  overrides?: Readonly<Record<string, unknown>>,
): RichBattleState

export function buildRichBattleState(
  overrides: Readonly<Record<string, unknown>> = {},
): RichBattleState {
  const ally = {
    stackId: 1,
    id: 1,
    name: 'Archer',
    count: 10,
    enemy: false,
    x: 160,
    y: 260,
    attack: 6,
    defense: 3,
    damageMin: 2,
    damageMax: 3,
    speed: 4,
    currentHealth: 10,
    maximumHealth: 10,
    shooter: true,
    canHealOrBuff: true,
    spellEffects: [{ name: 'Hâte', turns: 0 }],
  }
  const enemy = {
    stackId: 2,
    id: 2,
    name: 'Gobelin',
    count: 15,
    enemy: true,
    x: 420,
    y: 260,
    attack: 4,
    defense: 2,
    damageMin: 1,
    damageMax: 2,
    speed: 5,
    currentHealth: 5,
    maximumHealth: 5,
    canShootAt: false,
    canMeleeAt: true,
  }
  const blockedEnemy = {
    stackId: 3,
    id: 3,
    name: 'Orc',
    count: 8,
    enemy: true,
    x: 620,
    y: 260,
    canShootAt: false,
    canMeleeAt: false,
  }

  return {
    mode: 'battle',
    turn: true,
    round: 2,
    canAct: true,
    canWait: true,
    canRetreat: true,
    heroHasSpellbook: true,
    heroCanCast: true,
    activeStack: 1,
    activeUnit: ally,
    battleUnits: [ally, enemy, blockedEnemy],
    battleCells: [
      { hex: 20, x: 248, y: 260, reachable: true, actionLabel: 'Move' },
      { hex: 21, x: 336, y: 260, reachable: false },
      { hex: 25, x: 420, y: 260, reachable: false, actionLabel: 'Attack' },
    ],
    ...overrides,
  }
}
