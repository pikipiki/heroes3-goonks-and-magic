import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const read = (p: string): unknown => JSON.parse(fs.readFileSync(p, 'utf8'))

const root = 'mod/tum-era/',
  manifest = requireFixture(read(root + 'mod.json'), 'townPack')
const baseline = requireFixture(
  read('tests/fixtures/towns-stabilization-baseline.json'),
  'townReference',
)
const towns = requireFixture(
  read('tests/fixtures/town-upgrades-source.json'),
  'finalEvolutions',
)

test('All nine final evolutions have source costs, a real chain and a visible hall icon', () => {
  assert.equal(towns.rows.length, 9)
  assert.equal(new Set(towns.rows.map((r) => r.town)).size, 9)

  for (const row of towns.rows) {
    const file = 'config/' + row.town + '.json'

    assert(manifest.factions.includes(file))

    const t = required(
      requireFixture(read(root + 'content/' + file), 'finalTown')[
        'core:' + row.town
      ],
      'town',
    ).town
    const b = t.buildings.dwellingUp3Lvl7

    assert.deepEqual(b.cost, row.cost, row.town)
    assert.equal(b.upgrades, 'dwellingUp2Lvl7')
    assert(b.requires.includes('dwellingUp2Lvl7'))
    assert(!Object.hasOwn(b, 'id'))
    assert.equal(
      t.creatures[6].at(-1).includes(':')
        ? t.creatures[6].at(-1)
        : 'tum-era:' + t.creatures[6].at(-1),
      row.to,
    )
    assert(t.hallSlots.flat(2).includes('dwellingUp3Lvl7'))

    const icon = requireFixture(
      read(root + 'content/Sprites/' + t.buildingsIcons + '.json'),
      'hallIcons',
    ).images.find((i) => i.frame === row.hallId)

    assert(icon)
    assert(fs.existsSync(root + 'content/Sprites/' + icon.file))

    const from = manifest.creatures
      .map(
        (f) =>
          requireFixture(read(root + 'content/' + f), 'townDefinitions')[
            row.from
          ],
      )
      .find((v) => v?.upgrades)

    if (from === undefined) {
      throw new Error('Missing dependency')
    }

    if (from.upgrades === undefined) {
      throw new Error('Missing upgrades')
    }

    assert(
      from?.upgrades.some((k) => k === row.to || 'tum-era:' + k === row.to),
      row.town + ' chain',
    )
  }
})
test('Town stabilization preserves the existing artifacts, objects and source identities alongside reviewed additions', () => {
  const artifacts = requireFixture(
    read(root + 'content/config/native-artifacts.json'),
    'townArtifacts',
  )

  assert.deepEqual(Object.keys(artifacts).sort(), baseline.artifactKeys)
  assert.equal(baseline.artifactKeys.length, 56)
  assert.deepEqual(
    manifest.objects.filter((f) => baseline.objects.includes(f)),
    baseline.objects,
  )
  assert.equal(new Set(manifest.objects).size, manifest.objects.length)

  const registry = requireFixture(
    read(root + 'era-identities.json'),
    'townIdentities',
  )

  assert.deepEqual(
    Object.keys(registry.creatures)
      .map(Number)
      .filter((id) => baseline.freshCreatureSourceIds.includes(id))
      .sort((a, b) => a - b),
    baseline.freshCreatureSourceIds,
  )
})
test('Every fresh town dependency has exactly one final health experience row', () => {
  assert(manifest.creatures.includes('config/source-experience-defaults.json'))

  const merged = requireFixture(
    Object.assign(
      {},
      ...manifest.creatures.map((f) =>
        requireFixture(read(root + 'content/' + f), 'townDefinitions'),
      ),
    ),
    'townDefinitions',
  )
  const identities = requireFixture(
    read(root + 'era-identities.json'),
    'townIdentities',
  ).creatures
  // This invariant belongs to the reviewed town dependencies. Other source
  // actors can have their own experience tables without a health progression.

  for (const id of baseline.freshCreatureSourceIds) {
    const key = identities[id]

    assert(key, 'Registered town dependency: ' + id)

    const name = required(key.split(':')[1], 'unit name'),
      creature = merged[name]

    assert(creature, key + ' must be registered')

    if (creature.stackExperience === undefined) {
      throw new Error('Missing stack bonuses')
    }

    assert.equal(
      creature.stackExperience.filter(
        (r) => r.bonus.type === 'ERA_EXPERIENCE_HEALTH_PERCENT',
      ).length,
      1,
      key,
    )
  }

  const profiles = requireFixture(
    read(root + 'content/config/era-bridge-experience.json'),
    'townExperience',
  ).creatures

  for (const key of baseline.experienceProfileKeys)
    assert(
      Object.hasOwn(profiles, key),
      'Preserved published experience profile: ' + key,
    )

  for (const key of Object.values(
    requireFixture(read(root + 'era-identities.json'), 'townIdentities')
      .creatures,
  ))
    assert(
      Object.hasOwn(profiles, key),
      'Reviewed actor has an experience profile: ' + key,
    )
})
