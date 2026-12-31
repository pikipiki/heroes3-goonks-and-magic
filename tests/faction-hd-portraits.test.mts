import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import portraits, {
  eighthTierSheets,
} from '../web/faction-hd-portraits-data.mjs'
import castle from '../web/castle-hd-portraits-data.mjs'
import goonk from '../web/goonk-hd-portraits-data.mjs'
import { hasHDCreaturePortrait } from '../web/goonk-hd-portraits.mjs'
import { creaturePortrait } from '../web/creature-portraits.mjs'

import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

test('Every audited town evolution uses its own high-resolution portrait', () => {
  const audit = requireFixture(
    JSON.parse(
      fs.readFileSync(
        new URL('../outputs/creature-skin-audit/report.json', import.meta.url),
      ),
    ),
    'portraitAudit',
  )
  const entries = audit.rosters.flatMap((family) => family.units)
  const eighth = new Set(eighthTierSheets.flatMap(([, ...keys]) => keys))
  const artwork = Object.fromEntries(
    Object.entries({ ...portraits, ...castle }).filter(
      ([key]) => !eighth.has(key),
    ),
  )
  const regions = new Set<string>()
  const files = new Set<string>()

  assert.equal(entries.length, 198)
  assert.equal(Object.keys(artwork).length, entries.length)

  for (const { id } of entries) {
    assert(hasHDCreaturePortrait({ key: id }), id)
    assert(
      creaturePortrait({ id: 0, key: id }).includes(
        'data-creature-key="' + id + '"',
      ),
      id,
    )

    const rect = required(artwork[id.toLowerCase()], 'town portrait')

    assert(rect.w >= 350 && rect.h >= 350, id)
    regions.add(JSON.stringify(rect))
    files.add(rect.file)
  }

  assert.equal(regions.size, entries.length)

  for (const file of files) {
    const bytes = fs.readFileSync(new URL('../web/' + file, import.meta.url))

    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', file)
    assert(bytes.length > 10000, file)
  }
})

test('Every eighth-tier town creature has its own high-resolution portrait', () => {
  const towns = requireFixture(
    JSON.parse(
      fs.readFileSync(
        new URL(
          '../mod/tum-era/content/config/reviewed-eighth-town-access.json',
          import.meta.url,
        ),
      ),
    ),
    'portraitTowns',
  )
  const keys = Object.values(towns)
    .flatMap((town) => town.town.creatures[7])
    .map((key) => key.toLowerCase())
  const covered = new Set(eighthTierSheets.flatMap(([, ...units]) => units))

  assert.equal(keys.length, 18)
  assert.deepEqual([...covered].sort(), [...keys].sort())

  const regions = new Set<string>()

  for (const key of keys) {
    assert(hasHDCreaturePortrait({ key }), key)

    const rect = required(portraits[key], 'eighth portrait')

    assert(rect.w >= 350 && rect.h >= 350, key)
    regions.add(rect.file + ':' + rect.x)

    const bytes = fs.readFileSync(
      new URL('../web/' + rect.file, import.meta.url),
    )

    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', rect.file)
  }

  assert.equal(regions.size, keys.length)
})

test('Adibou has dedicated base and crowned HD artwork', () => {
  const conflux = required(
    eighthTierSheets.find(([town]) => town === 'conflux'),
    'conflux',
  ).slice(1)

  for (const [index, key] of ['adibou', 'adibouRoyal'].entries()) {
    assert(hasHDCreaturePortrait({ key: 'goonk:' + key }), key)

    if (conflux[index] === undefined) {
      throw new Error('Missing creature key')
    }

    assert.notDeepEqual(goonk[key.toLowerCase()], portraits[conflux[index]])

    const portraitFile = required(
      goonk[key.toLowerCase()],
      'dedicated portrait',
    )

    assert.equal(portraitFile.file, 'h3-theme/goonks/adibou-v1.webp')

    const portraitPosition = required(
      goonk[key.toLowerCase()],
      'dedicated portrait',
    )

    assert.equal(portraitPosition.x, index * 768 + 2)
  }

  assert.match(
    fs.readFileSync(
      new URL('../scripts/pack-goonk-hd-portraits.mjs', import.meta.url),
      'utf8',
    ),
    /'adibou','adibouRoyal'/,
  )
})
