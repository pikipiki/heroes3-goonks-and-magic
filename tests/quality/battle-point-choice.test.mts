import { expect, test } from 'vitest'
import { battleCapabilities } from '../../web/battle-phase.mjs'
import { chooseBattlePoint } from '../../web/battle-point-choice.mjs'

const place = { x: 300, y: 322 }
const manual = {
  mode: 'battle',
  canAct: true,
  manualControl: true,
  round: 1,
  activeStack: 1,
}
const enemy = { ...place, stackId: 7, enemy: true }

function choose(
  state: object,
  options: object = {},
): ReturnType<typeof chooseBattlePoint> & {
  readonly point?: { readonly x: number; readonly y: number } | null
  readonly moving?: boolean
} {
  const battle = { ...manual, ...state }

  return chooseBattlePoint({
    state: battle,
    capabilities: battleCapabilities(battle),
    point: place,
    previous: null,
    vertical: false,
    oneClick: false,
    ...options,
  })
}

test.each([
  { x: 57, y: 300 },
  { x: 743, y: 300 },
  { x: 300, y: 85 },
  { x: 300, y: 559 },
])('presses the engine controls around the board at $x, $y', (point) => {
  expect(choose({}, { point })).toEqual({ kind: 'pressed', point })
  expect(choose({ spellTargeting: true }, { point })).toEqual({
    kind: 'ignored',
  })
})

test('ignores the board while the player cannot act', () => {
  expect(choose({ canAct: false })).toEqual({ kind: 'ignored' })
  expect(choose({}, { point: { x: NaN, y: NaN } })).toEqual({ kind: 'ignored' })
})

test('casts the spell on the nearest accepted cell', () => {
  const cell = { ...place, hex: 42, spellTarget: true }

  expect(choose({ spellTargeting: true, battleCells: [cell] })).toEqual({
    kind: 'ordered',
    order: 'spell',
    point: place,
    hex: 42,
    moving: false,
  })
  expect(
    choose({
      spellTargeting: true,
      battleUnits: [enemy],
      battleCells: [{ ...place, hex: 42 }],
    }),
  ).toEqual({ kind: 'aimed', point: place })
  expect(
    choose({ spellTargeting: true, battleCells: [{ ...cell, hex: null }] }),
  ).toEqual({ kind: 'aimed', point: place })
})

test('explains that a spell has no target there', () => {
  expect(choose({ spellTargeting: true })).toEqual({
    kind: 'aimed',
    point: null,
    notice: 'This spell cannot target that unit or hex.',
  })
})

test('moves only the friendly units during the tactics phase', () => {
  const tactics = { tacticsMode: true, canEndTactics: true }

  expect(choose({ ...tactics, battleUnits: [enemy] })).toEqual({
    kind: 'ignored',
  })
  expect(
    choose({ ...tactics, battleUnits: [{ ...enemy, enemy: false }] }),
  ).toEqual({ kind: 'pressed', point: place })
})

test('refuses an enemy out of reach and a blocked cell', () => {
  const far = { ...enemy, canShootAt: false, canMeleeAt: false }

  expect(choose({ battleUnits: [far] })).toEqual({
    kind: 'refused',
    notice: 'Target out of range. Move closer before attacking.',
  })
  expect(choose({ battleUnits: [{ ...far, canShootAt: true }] }).kind).toBe(
    'selected',
  )
  expect(choose({ battleUnits: [{ ...far, canMeleeAt: true }] }).kind).toBe(
    'selected',
  )
  expect(choose({ battleCells: [{ ...place, reachable: false }] })).toEqual({
    kind: 'refused',
    notice: 'Cette case est hors de portée ou bloquée.',
  })
})

test('attacks an accepted enemy at once', () => {
  const battleCells = [{ ...place, hex: 42, actionLabel: 'Attack' }]

  expect(choose({ battleUnits: [enemy], battleCells })).toEqual({
    kind: 'ordered',
    order: 'action',
    point: place,
    hex: 42,
    moving: false,
  })
  expect(
    choose({ battleCells: [{ ...battleCells[0], siegeTarget: true }] }).kind,
  ).toBe('ordered')
})

test('confirms a move with a second touch unless one touch is enough', () => {
  const battleCells = [
    { ...place, hex: 42, reachable: true, actionLabel: 'Move' },
  ]
  const shown = { kind: 'selected', point: place, moving: true }

  expect(choose({ battleCells })).toEqual(shown)
  expect(choose({ battleCells }, { previous: { x: place.x, y: 364 } })).toEqual(
    shown,
  )
  expect(choose({ battleCells }, { previous: place }).kind).toBe('ordered')
  expect(choose({ battleCells }, { oneClick: true }).kind).toBe('ordered')
  expect(choose({ battleUnits: [{ ...enemy, stackId: 1 }] }).moving).toBe(true)
})

test('touches the drawn body of a unit', () => {
  const battleUnits = [enemy]

  const kindAt = (
    point: { x: number; y: number },
    vertical: boolean,
  ): { readonly x: number; readonly y: number } | null | undefined =>
    choose({ battleUnits }, { point, vertical }).point

  expect(kindAt({ x: 300, y: 270 }, false)).toEqual(place)
  expect(kindAt({ x: 300, y: 270 }, true)).not.toEqual(place)
  expect(kindAt({ x: 320, y: 326 }, true)).toEqual(place)
})
