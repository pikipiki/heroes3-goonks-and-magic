import { expect, it, vi } from 'vitest'

import type { BattleReliefSprite } from '../../src/browser/battle-relief.types.mts'
import type * as Spells from '../../src/browser/battle-spells.mts'
import type { BattleCamera } from '../../src/browser/battle-state.mts'

const { createBattleSpells } = await vi.importActual<typeof Spells>(
  '../../generated/web/battle-spells.mjs',
)
const CASTER = { stackId: 1, x: 40, y: 280 }
const TARGET = { stackId: 4, x: 146, y: 280 }
const HIDDEN_TARGET = { stackId: 9, x: 300, y: 320 }
const AIMED = { x: 150, y: 290 }
const SHOWN_PLACE = { x: 152, y: 284 }
const SPRITE: BattleReliefSprite = {
  bounds: { stackId: 4, x: 0, y: 0, w: 40, h: 76, renderX: 0, renderY: 0 },
  place: SHOWN_PLACE,
  index: 0,
}

const FIREBALL: BattleCamera = {
  sequence: 3,
  active: true,
  kind: 'spell',
  label: 'Fireball',
  actor: CASTER,
  targets: [TARGET, HIDDEN_TARGET],
  destination: AIMED,
}

function camera(changes: Partial<BattleCamera> = {}): BattleCamera {
  return { ...FIREBALL, ...changes }
}

function follow(battleCamera?: BattleCamera) {
  const magic = createBattleSpells()
  const state = battleCamera ? { battleCamera } : {}

  return magic.follow({ state, sprites: [SPRITE] })
}

it('gives the spell with the shown place of its targets', () => {
  const { spell, strike } = follow(camera())
  const places = [SHOWN_PLACE, { x: HIDDEN_TARGET.x, y: HIDDEN_TARGET.y }]

  expect(spell).toEqual({ name: 'Fireball', centre: AIMED, places })
  expect(strike).toEqual({ start: CASTER, places })
})

it('keeps the same spell during one action and renews it at the next', () => {
  const magic = createBattleSpells()
  const seen = { state: { battleCamera: camera() }, sprites: [SPRITE] }
  const next = { ...seen, state: { battleCamera: camera({ sequence: 4 }) } }
  const first = magic.follow(seen).spell

  expect(magic.follow(seen).spell).toBe(first)

  const second = magic.follow(next).spell

  expect(second).not.toBe(first)

  magic.forget()

  expect(magic.follow(next).spell).not.toBe(second)
})

it('names each spell and leaves the shots to their own drawing', () => {
  const shot = follow(camera({ kind: 'shoot', targets: [], actor: null }))
  const strange = follow(camera({ label: 'Unwritten spell' }))
  const nameless = follow({ sequence: 3, active: true, kind: 'spell' })

  expect(shot.spell).toBeUndefined()
  expect(shot.strike).toEqual({ start: undefined, places: [AIMED] })
  expect(strange.spell?.name).toBe('Unwritten spell')
  expect(nameless.spell?.name).toBe('')
})

it('shows nothing between two actions', () => {
  const none = { spell: undefined, strike: undefined }

  expect(follow()).toEqual(none)
  expect(follow(camera({ active: false }))).toEqual(none)
  expect(
    follow({ sequence: 3, active: true, kind: 'move' }).strike?.places,
  ).toEqual([])
})
