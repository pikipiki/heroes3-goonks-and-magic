import test from 'node:test'
import assert from 'node:assert/strict'
import filesystem from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { createProductionObjectResolvers } from '../scripts/era-bridge/objects/production-resolvers.mjs'

import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'

import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

test(
  'review candidates and registered creatures preserve source shots and final Archer profiles',
  { skip: !process.env.TUM_NATIVE_CLOSED_REVIEW },
  () => {
    const outputRoot = path.resolve(
      required(process.env.TUM_NATIVE_CLOSED_REVIEW, 'review root'),
    )
    const projectRoot = path.resolve(
      process.env.TUM_PROJECT_ROOT || process.cwd(),
    )
    const sourceRoot = path.resolve(
      process.env.TUM_SOURCE_ROOT ||
        process.env.TUM_SOURCE ||
        '../Third-Upgrade-Mod-Full',
    )
    const { byEra, byNative } = createProductionObjectResolvers({
      projectRoot,
      sourceRoot,
    })

    const read = (filename: string): unknown =>
      JSON.parse(filesystem.readFileSync(path.join(outputRoot, filename)))

    const report = requireFixture(
      read('native-closed-import-review.json'),
      'closedDataset',
    )
    const candidates = requireFixture(
      read('content/config/native-closed-creatures.candidate.json'),
      'closedCandidates',
    )
    const profiles = requireFixture(
      read('content/config/era-bridge-experience.candidate.json'),
      'closedProfiles',
    ).creatures
    const reviewedIds = [239, 265, 266, 298, 315, 318, 319, 328]

    const definitionFor = (sourceId: number) => {
      const key = byEra.get(sourceId)
      const known = key === undefined ? undefined : byNative.get(key)

      return requireFixture(
        known ?? candidates['eraCreature' + sourceId],
        'closedDefinition',
      )
    }

    assert.equal(report.activationReady, false)
    assert(!filesystem.existsSync(path.join(outputRoot, 'mod.json')))
    assert.deepEqual(
      report.candidateIds,
      reviewedIds.filter((sourceId) => !byEra.has(sourceId)),
    )
    checkProfiles(profiles)
    assert.equal(definitionFor(318).shots, 12)
    assert.equal(
      definitionFor(328).shots,
      0,
      'Source shooter with zero ammo stays zero; no invented ammunition',
    )

    for (const sourceId of reviewedIds) {
      const definition = definitionFor(sourceId)

      assert.equal(
        Object.values(definition.abilities).filter(
          (ability) => ability.type === 'SKELETON_TRANSFORMER_TARGET',
        ).length,
        1,
      )
    }

    checkAssets(report, outputRoot)
  },
)

function checkProfiles(
  profiles: ReturnType<typeof requireFixture<'closedProfiles'>>['creatures'],
): void {
  assert.equal(
    required(profiles['core:archangel'], 'archer profile').fullRank10,
    147000,
  )
  assert.equal(
    required(profiles['tum-era:redBonesDragon'], 'archer profile').fullRank10,
    147000,
  )

  const skeletonProfile =
    profiles['third-upgrades:skeletonKnight'] ??
    Object.entries(profiles).find(([name]) => /skeletonKnight/i.test(name))?.[1]

  assert.equal(
    required(skeletonProfile, 'skeleton profile').experienceMultiplier,
    0.5,
  )

  for (const sourceId of [265, 266, 298, 319]) {
    const profile = required(
      profiles['tum-era:eraCreature' + sourceId],
      'creature profile',
    )

    assert.equal(profile.fullRank10, 147000)
    assert.equal(profile.rank11Extra, 14700)
  }
}

function checkAssets(
  report: ReturnType<typeof requireFixture<'closedDataset'>>,
  outputRoot: string,
): void {
  for (const sourceId of report.candidateIds) {
    const record = required(
      report.records.find((entry) => entry.eraId === sourceId),
      'candidate',
    )

    assert.equal(record.obligations.length, 0)
    assert.equal(
      required(record.experienceFinalization, 'experience').usesNativeLevel,
      false,
    )

    for (const asset of record.assets) {
      const bytes = filesystem.readFileSync(path.join(outputRoot, asset.path))

      assert.equal(
        crypto.createHash('sha256').update(bytes).digest('hex'),
        asset.sha256,
      )
      assert.equal(bytes.length, asset.bytes)
    }
  }
}
