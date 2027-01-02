import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  reviewedPrimordialFields,
  reviewedPrimordialExperience,
  compilePrimordial,
  SOURCE_PRIMORDIAL_CONTRACT as contract,
} from '../scripts/era-bridge/roster8/primordial-source.mjs'
import { readEraArchive } from '../scripts/era-bridge/resources.mjs'
import { parseCreatureExperience } from '../scripts/era-bridge/creatures/crexpbon.mjs'
import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'
declare const JSON: NodeFixtureJson
const source = process.env.TUM_SOURCE || '../Third-Upgrade-Mod-Full',
  available = fs.existsSync(source + '/Data/AmeCre.pac')
const archive = available
    ? readEraArchive(fs.readFileSync(source + '/Data/AmeCre.pac'))
    : null,
  rows = archive
    ? parseCreatureExperience(
        archive.extract('crexpbon.txt').toString('latin1'),
      )
    : [],
  installedRows = parseCreatureExperience(
    fs.readFileSync(
      'mod/wake-of-gods/Mods/stackExperience/Content/data/crexpbon.txt',
      'latin1',
    ),
  )
const read = (p: string): unknown => JSON.parse(fs.readFileSync(p)),
  fearBonus = {
    ...requireFixture(
      read('mod/tum-era/content/config/antichrist.json'),
      'fearDefinition',
    ).antichrist.abilities.fearful,
    ...requireFixture(
      read('mod/tum-era/content/config/source-fear-markers.json'),
      'fearMarker',
    ).antichrist.abilities.fearful,
  }
for (const sourceId of [346, 347])
  test(
    'whole' +
      sourceId +
      ' rejects unreviewed CFG/XP and composes source own/default rows once',
    { skip: !available },
    () => {
      const cfg = fs.readFileSync(
        source + '/Data/Creatures/' + sourceId + '.cfg',
        'utf8',
      )
      assert.equal(
        reviewedPrimordialFields(cfg, { sourceId, contract }).Level,
        6,
      )
      assert.throws(() =>
        reviewedPrimordialFields(cfg + 'Unknown=1\n', { sourceId, contract }),
      )
      assert.throws(() =>
        reviewedPrimordialFields(cfg + 'Fear=1\n', { sourceId, contract }),
      )
      const own = reviewedPrimordialExperience(rows, { sourceId, contract })
      assert.equal(own.length, 8)
      const altered = structuredClone(rows)
      required(
        altered.find((r) => r.creature === sourceId && r.code === 'p'),
        'experience row',
      ).values[0] = 10
      assert.throws(() =>
        reviewedPrimordialExperience(altered, { sourceId, contract }),
      )
      const result = compilePrimordial({
        cfg,
        sourceId,
        contract,
        rows,
        installedRows,
        fearBonus,
        resolveCreature: (id) => (id === 254 ? 'tum-era:necrossDragon' : null),
      })
      assert.equal(result.activation, false)
      assert.equal(result.nativeValidated, false)
      assert.equal(result.definition.special, true)
      assert.equal(result.definition.abilities.sourceInitialCasts.val, 10)
      assert.equal(result.defaults.replacedByOwn.length, 5)
      assert.deepEqual(result.defaults.rows, [])
      assert.equal(
        result.definition.stackExperience.filter(
          (r) => r.bonus.type === 'ERA_EXPERIENCE_HEALTH_PERCENT',
        ).length,
        1,
      )
      assert.equal(
        result.definition.stackExperience.some(
          (r) => r.bonus.type === 'STACK_HEALTH',
        ),
        false,
      )
      checkStatBonuses(result)
      assert.deepEqual(
        result.sourceRuntimeRows.map((r) => r.spell),
        sourceId === 346 ? [21, 13] : [16, 20],
      )
      assert(
        result.sourceRuntimeRows.every(
          (r) =>
            r.mastery === 3 &&
            r.rankChances[0] === 0 &&
            r.rankChances[10] === 100,
        ),
      )
      assert.equal(
        result.definition.stackExperience.some((r) =>
          ['BEFORE_ATTACK_CAST', 'AFTER_ATTACK_CAST'].includes(r.bonus.type),
        ),
        false,
      )
    },
  )

function checkStatBonuses(result: ReturnType<typeof compilePrimordial>): void {
  for (const [stat, subtype] of [
    ['PRIMARY_SKILL', 'primarySkill.attack'],
    ['PRIMARY_SKILL', 'primarySkill.defence'],
    ['CREATURE_DAMAGE', 'creatureDamageMax'],
    ['CREATURE_DAMAGE', 'creatureDamageMin'],
  ]) {
    const xp = result.definition.stackExperience.filter(
      (r) => r.bonus.type === stat && r.bonus.subtype === subtype,
    )
    assert.equal(xp.length, 1)
    const statBonus = required(xp[0], 'statBonus')
    assert.deepEqual(statBonus.values, [2, 4, 6, 8, 10, 12, 14, 16, 18, 20])
  }
}
