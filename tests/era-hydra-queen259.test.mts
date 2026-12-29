import test from 'node:test'
import assert from 'node:assert/strict'
import { compileArtifact } from '../scripts/era-bridge/artifacts/artifacts.mjs'
import { validateHydraQueen259 } from '../scripts/era-bridge/artifacts/hydra-queen259.mjs'
test('259 remains unbound until the initialized-stack gate is explicitly supplied', () => {
  const options = {
    id: 259,
    text: '',
    resolveArtifact: (id: number) => 'tum-era:artifact' + id,
  }
  assert.equal(compileArtifact(options).ok, false)
  const bound = compileArtifact({
    ...options,
    authorizeAdapters: ['hydraQueen'],
  })
  assert.equal(bound.ok, true)
  assert.deepEqual(
    bound.patch.components,
    [175, 176, 177, 178].map((n) => 'tum-era:artifact' + n),
  )
  assert.deepEqual(bound.patch.bonuses, {})
  assert.deepEqual(
    validateHydraQueen259({
      schemaVersion: 1,
      artifact: 'tum-era:artifact259',
    }),
    { schemaVersion: 1, artifact: 'tum-era:artifact259' },
  )
  for (const root of [
    { schemaVersion: 1, artifact: 'core:spellBook' },
    { schemaVersion: 1, artifact: 'tum-era:artifact259', allUnits: true },
  ])
    assert.throws(() => validateHydraQueen259(root))
})
