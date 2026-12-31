import { requireFixture } from './quality/node-fixture.mts'
import { required } from '../src/browser/required-value.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { readDefFrame } from '../scripts/era-bridge/def-frame.mjs'

const read = (f: string): unknown => JSON.parse(fs.readFileSync(f, 'utf8')),
  sha = (b: Uint8Array) => crypto.createHash('sha256').update(b).digest('hex'),
  base = 'mod/tum-era/content',
  patch = requireFixture(
    read(base + '/config/source-level8-visuals.json'),
    'levelEightPatch',
  ),
  report = requireFixture(
    read('outputs/source-level8-visuals/import-report.json'),
    'levelEightReport',
  )

test('Source-correct lower forms override only graphics through independent resource paths', () => {
  const manifest = requireFixture(
    read('mod/tum-era/mod.json'),
    'levelEightManifest',
  )

  assert(manifest.creatures.includes('config/source-level8-visuals.json'))
  assert.equal(Object.keys(patch).length, 4)

  for (const row of report.creatures) {
    const d = required(
      patch['wake-of-gods.level8units:' + row.key],
      'base graphics',
    )

    assert.deepEqual(Object.keys(d), ['graphics'])

    for (const field of ['animation', 'map', 'iconSmall', 'iconLarge']) {
      if (d.graphics[field] === undefined) {
        throw new Error('Missing sprite')
      }

      assert(
        d.graphics[field].startsWith('tum-era/source-level8/' + row.key + '/'),
      )
    }

    for (const asset of row.assets.filter((a) => a.sha256)) {
      const file = base + '/Sprites/' + d.graphics[asset.field]

      assert.equal(
        sha(fs.readFileSync(file)),
        asset.sha256,
        'Retain audited original ' + row.key + ' ' + asset.field,
      )
    }
  }
})
test('Final evolutions have distinct combat sprites from their preceding forms, even with WoG Graphics Fix active', () => {
  const finalFiles = {
    guardianOfZeus: 'guardian-zeus.json',
    antichrist: 'antichrist.json',
    redBonesDragon: 'red-bones-dragon.json',
    nightmareHydra: 'nightmare-hydra.json',
  }

  for (const row of report.creatures) {
    const before = fs.readFileSync(
        base +
          '/Sprites/' +
          required(
            patch['wake-of-gods.level8units:' + row.key],
            'base graphics',
          ).graphics.animation,
      ),
      d = required(
        requireFixture(
          read(base + '/config/' + finalFiles[row.final]),
          'levelEightEvolution',
        )[row.final],
        'evolution graphics',
      ),
      after = fs.readFileSync(
        base +
          '/Sprites/' +
          d.graphics.animation.replace(/\.def$/i, '') +
          '.def',
      )

    assert.notEqual(
      sha(before),
      sha(after),
      row.key + ' animation must differ from ' + row.final,
    )
    assert.notEqual(
      sha(readDefFrame(before, 0).rgba),
      sha(readDefFrame(after, 0).rgba),
      row.key + ' first frame must differ from ' + row.final,
    )
  }
})
