import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const read = (p: string): unknown =>
    JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url))),
  base = read('tests/fixtures/publication035/baseline.json'),
  manifest = read('mod/tum-era/mod.json'),
  stats = requireFixture(
    read('mod/tum-era/content/config/source35-stat-patches.json'),
    'statChanges',
  ),
  sources = requireFixture(
    read('tests/fixtures/publication035/scalar-source.json'),
    'statSources',
  ),
  costs = requireFixture(
    read('tests/fixtures/publication035/cost-source.json'),
    'upgradePrices',
  ),
  six = requireFixture(
    read('mod/tum-era/content/config/source-fearless-six.json'),
    'immunityClasses',
  )

const resources = [
  'wood',
  'mercury',
  'ore',
  'sulfur',
  'crystal',
  'gems',
  'gold',
]

test('all66patch entries contain only source-exact numeric primitive fields', () => {
  assert.equal(Object.keys(stats).length, 66)

  const direct: Record<string, string> = {
    hitPoints: 'health',
    attack: 'attack',
    defense: 'defense',
    speed: 'speed',
    growth: 'growth',
    aiValue: 'aiValue',
    fightValue: 'fightValue',
    shots: 'shots',
  }

  for (const [key, p] of Object.entries(stats)) {
    assert(!key.startsWith('tum-era:'))

    const source = sources[key]

    assert(source)

    for (const [field, value] of Object.entries(p)) {
      if (field === 'damage') {
        for (const [k, n] of Object.entries(value)) {
          assert(['min', 'max'].includes(k))
          assert.equal(n, source[k === 'min' ? 'damageMin' : 'damageMax'])
        }
      } else if (field === 'cost') {
        for (const [k, n] of Object.entries(value)) {
          assert(resources.includes(k))
          assert.equal(n, source.cost[resources.indexOf(k)])
        }
      } else {
        assert(
          field in direct,
          'No ability/biology/XP/level/roster/graphics change',
        )

        if (direct[field] === undefined) {
          throw new Error('Missing source field')
        }

        assert.equal(value, source[direct[field]])
      }

      for (const n of typeof value === 'object'
        ? Object.values(value)
        : [value])
        assert(Number.isInteger(n) && n >= 0 && n <= 2147483647)
    }
  }
})
test('all63original third-upgrade costs replace all7resources without graph changes', () => {
  assert.equal(costs.rows.length, 63)

  for (const row of costs.rows) {
    assert.equal(row.nativeId, row.sourceId - 20)
    assert.equal(row.nativeKey, 'dwellingUp2Lvl' + (row.sourceId - 63))

    const file = requireFixture(
        read(
          'mod/tum-era/content/config/third-upgrade-costs/' +
            row.town +
            '.json',
        ),
        'townBuildings',
      ),
      d = required(
        required(file['core:' + row.town], 'town').town.buildings[
          row.nativeKey
        ],
        'building',
      )

    assert.deepEqual(Object.keys(d), ['cost'])
    assert.deepEqual(Object.keys(d.cost), resources)
    assert.deepEqual(d.cost, row.after)
  }

  assert.equal(costs.rows.filter((r) => r.changed).length, 62)
})
test('only six existing WotC classes receive proven core fear immunity', () => {
  assert.deepEqual(
    Object.keys(six).sort(),
    [
      'third-upgrades:tumHolyChampion',
      'third-upgrades:tumLegendaryUnicorn',
      'third-upgrades:tumAstralCerberus',
      'third-upgrades:tumPhosphorescentTroglodyte',
      'third-upgrades:tumBlackMinotaur',
      'third-upgrades:tumInquisitor',
    ].sort(),
  )

  for (const d of Object.values(six))
    assert.deepEqual(d, {
      abilities: {
        eraSourceFearless: {
          type: 'FEARFUL',
          val: 0,
          valueType: 'INDEPENDENT_MIN',
        },
      },
    })
})
