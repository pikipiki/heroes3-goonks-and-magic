import { required } from '../src/browser/required-value.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  validateEyesDaily,
  validateEmeraldRange,
} from '../scripts/era-bridge/artifacts/eyes275276-validation.mjs'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const proof = requireFixture(
    JSON.parse(
      fs.readFileSync(
        new URL(
          '../outputs/wog-priorities-0.4.147/native-eyes275-276.json',
          import.meta.url,
        ),
      ),
    ),
    'dailyEyes',
  ),
  hash = proof.report.eyesStage.definitionSha256

test('six actual daily pair/banners/owner controls and physical Goonk52 satisfy activation prerequisite', () => {
  assert.equal(validateEyesDaily(proof, hash), true)
  assert.throws(() => validateEyesDaily(proof, '0'.repeat(64)))
})
test('incomplete pairs, lost XP/banner and missing owner isolation cannot pass', () => {
  for (const change of [
    (p: typeof proof) => delete p.report['eye276rank10-equipped'],
    (p: typeof proof) =>
      (p.report['eye275rank9-equipped'].after.armies[0].slots[1].key =
        'wake-of-gods.creatures:dracolich'),
    (p: typeof proof) =>
      (p.report['eye275rank10-equipped'].after.armies[0].slots[0].experience =
        0),
    (p: typeof proof) =>
      (required(
        required(
          p.report['eye276rank9-equipped'].after.troopEquipment.troops.find(
            (t) => t.slot === 1,
          ),
          'slot',
        ).equipped,
        'equipment',
      ).id = -1),
    (p: typeof proof) =>
      (p.report['eye275rank9-equipped'].observed.totalExperience = 0),
  ]) {
    const mutated = structuredClone(proof)

    change(mutated)
    assert.throws(() => validateEyesDaily(mutated, hash))
  }
})
test('historical b93 daily proof cannot substitute for full future158 range validation', () => {
  assert.throws(() => validateEmeraldRange(proof, hash))

  const historical = structuredClone(proof)

  historical.passed = true
  historical.allControlsComplete = true
  assert.throws(() => validateEmeraldRange(historical, hash))
})

const future = requireFixture(
  JSON.parse(
    fs.readFileSync(
      new URL(
        '../outputs/wog-priorities-0.4.147/native-eyes-range158.json',
        import.meta.url,
      ),
    ),
  ),
  'eyesRange',
)

test('eight actual158 source/scope cases pass independent activation validation', () => {
  assert.equal(validateEmeraldRange(future, hash), true)
})
test('pre-correction swapped Bless, changed ordinary scope and invented caster are rejected', () => {
  for (const change of [
    (p: typeof future) =>
      (required(
        p.report.emeraldRange275EquippedBasic.phases.find(
          (v) => v.phase === 'bless',
        ),
        'bless',
      ).loss = 31),
    (p: typeof future) =>
      delete p.report.emeraldRangeOtherArtifactEquippedBasic,
    (p: typeof future) =>
      (p.report.emeraldRange273EquippedAdvanced.injections.curse.spell = 41),
  ]) {
    const mutated = structuredClone(future)

    change(mutated)
    assert.throws(() => validateEmeraldRange(mutated, hash))
  }
})
