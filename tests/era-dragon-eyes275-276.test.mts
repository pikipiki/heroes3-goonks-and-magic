import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { compileArtifact } from '../scripts/era-bridge/artifacts/artifacts.mjs'
import type { ArtifactCompileOptions } from '../scripts/era-bridge/artifacts/artifacts.mjs'

const sources = {
    275: 'DamageMin=2\nUpgradeFrom=343\nUpgradeTo=134\nUpgradeFrom2=196\nUpgradeTo2=134',
    276: 'DamageMax=2\nUpgradeFrom=344\nUpgradeTo=135\nUpgradeFrom2=196\nUpgradeTo2=135',
  },
  resolveCreature = (id: number) => 'source:' + id

for (const id of [275, 276] satisfies (keyof typeof sources)[])
  test(
    'original Eye' + id + ' retains both daily pairs and exact damage endpoint',
    () => {
      const options = {
          id,
          text: sources[id],
          resolveCreature,
          aiPolicy: 'native-vcmi',
        } satisfies ArtifactCompileOptions,
        r = compileArtifact({
          ...options,
          authorizeAdapters: ['artifactDailyConversions'],
        })

      assert.equal(r.ok, true)

      if (r.adapters[0] === undefined || r.adapters[0].upgrades === undefined) {
        throw new Error('Missing daily upgrades')
      }

      assert.deepEqual(
        r.adapters[0].upgrades.map((x) => [x.from, x.to]),
        id === 275
          ? [
              ['source:343', 'source:134'],
              ['source:196', 'source:134'],
            ]
          : [
              ['source:344', 'source:135'],
              ['source:196', 'source:135'],
            ],
      )
      assert.deepEqual(
        r.patch.bonuses[id === 275 ? 'DamageMin' : 'DamageMax'],
        {
          type: 'CREATURE_DAMAGE',
          val: 2,
          subtype: id === 275 ? 'creatureDamageMin' : 'creatureDamageMax',
          stacking: 'ALWAYS',
        },
      )
      assert.equal(compileArtifact(options).ok, false)
      assert.equal(
        compileArtifact({
          ...options,
          text: sources[id].replace(/UpgradeTo2=.*/, ''),
          authorizeAdapters: ['artifactDailyConversions'],
        }).ok,
        false,
      )
    },
  )

test(
  'actual shipped Eye CFGs match both complete reviewed source texts',
  { skip: !process.env.TUM_SOURCE },
  () => {
    for (const id of [275, 276] satisfies (keyof typeof sources)[])
      assert.equal(
        fs
          .readFileSync(
            process.env.TUM_SOURCE + '/Data/artifacts/' + id + '.cfg',
            'utf8',
          )
          .replace(/\r/g, '')
          .trim(),
        sources[id],
      )
  },
)
