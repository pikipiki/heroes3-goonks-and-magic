import test from 'node:test'
import assert from 'node:assert/strict'
import { compileArtifact } from '../scripts/era-bridge/artifacts/artifacts.mjs'
import { validateOrbChaos238 } from '../scripts/era-bridge/artifacts/orb-chaos238.mjs'
test('238 keeps all four source protections and requires its separate MR0 binding', () => {
  const options = {
    id: 238,
    text: 'Autospell=30\nAutospell2=31\nAutospell3=32\nAutospell4=33',
    resolveSpell: (id: number): string => 'sourceSpell' + id,
    resolveArtifact: (id: number): string => 'sourceArtifact' + id,
  }
  assert.equal(compileArtifact(options).ok, false)
  const result = compileArtifact({
    ...options,
    authorizeAdapters: ['orbChaos'],
  })
  assert.equal(result.ok, true)
  assert.deepEqual(
    result.patch.components,
    [79, 80, 81, 82].map((id) => 'sourceArtifact' + id),
  )
  assert.equal(Object.keys(result.patch.bonuses).length, 4)
  for (const b of Object.values(result.patch.bonuses)) {
    assert.equal(b.type, 'OPENING_BATTLE_SPELL')
    assert.equal(b.val, 50)
    assert.equal(b.addInfo[0], 3)
  }
  assert.deepEqual(
    validateOrbChaos238({ schemaVersion: 1, artifact: 'tum-era:artifact238' }),
    { schemaVersion: 1, artifact: 'tum-era:artifact238' },
  )
  assert.throws(() =>
    validateOrbChaos238({
      schemaVersion: 1,
      artifact: 'tum-era:artifact238',
      anyHeroProxy: true,
    }),
  )
})
