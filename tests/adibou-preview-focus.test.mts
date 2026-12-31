import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { referenceScale } from '../scripts/audit/creature-preview-focus.mjs'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const source = requireFixture(
  JSON.parse(
    fs.readFileSync('work/vcmi-wasm/config/mobile-creature-focus.json'),
  ),
  'creatureFocus',
)
const overlay = requireFixture(
  JSON.parse(
    fs.readFileSync('mod/goonk/Content/config/mobile-creature-focus.json'),
  ),
  'creatureFocus',
)

test('Adibou gets a measured focus while other creatures keep their original resting zoom', () => {
  for (const [key, value] of Object.entries(source)) {
    if (!key.startsWith('GOONK/')) assert.deepEqual(overlay[key], value, key)
    else {
      if (overlay[key] === undefined) {
        throw new Error('Missing focus')
      }

      assert.deepEqual(overlay[key].reference, value.reference, key)
      assert.deepEqual(overlay[key].origin, value.origin, key)
    }
  }

  for (const key of ['GOONK/ADIBOU', 'GOONK/ADIBOU-EVO']) {
    const entry = overlay[key]

    assert(entry)
    assert(
      entry.reference[2] < 150 && entry.reference[3] < 150,
      'Focus the measured body, not the 450×400 combat canvas',
    )

    const scale = referenceScale(entry),
      w = (entry.reference[2] * scale) / 100,
      h = (entry.reference[3] * scale) / 130

    assert(w <= 0.951 && h <= 0.801)
    assert(
      Math.max(w, h) >= 0.799,
      'Use the same 80%-height/95%-width fit as other native Goonks',
    )

    if (entry.centers['12'] === undefined) {
      throw new Error('Missing combat center')
    }

    assert(entry.centers['2'].length >= 4)
    assert(entry.centers['12'].length >= 4)
  }
})
