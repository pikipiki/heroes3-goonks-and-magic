import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const creatures = requireFixture(
  JSON.parse(fs.readFileSync('mod/goonk/Content/config/creatures.json')),
  'roster',
)

test('Adibou keeps legacy saved-game identifiers while using independent nose and royal-hoot attacks', () => {
  const base = creatures.adibou,
    royal = creatures.adibouRoyal

  assert.deepEqual(base.compatibilityIdentifiers, ['planeswalker'])
  assert.deepEqual(royal.compatibilityIdentifiers, ['elementalist'])
  assert.deepEqual(base.upgrades, ['adibouRoyal'])
  assert.deepEqual(base.abilities, {})
  assert.deepEqual(royal.abilities.royalHoot, {
    type: 'SPELL_AFTER_ATTACK',
    subtype: 'spell.magicArrow',
    val: 100,
    addInfo: [1, 0],
  })
  assert.equal(royal.abilities.hootPower.val, 100)

  for (const unit of [base, royal]) {
    assert.match(unit.description, /carrot-nose/)
    assert.doesNotMatch(unit.description, /beak|teleport/i)
    assert(
      !Object.values(unit.abilities).some((b) =>
        ['FLYING', 'SPELLCASTER', 'CASTS'].includes(b.type),
      ),
    )
  }
})
