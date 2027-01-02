import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'
declare const JSON: NodeFixtureJson
const root = 'mod/tum-era/content/config/',
  read = (name: string): unknown =>
    JSON.parse(fs.readFileSync(root + name + '.json'))
test('Reviewed artifacts retain source slots, fixed opening power and precise level spell sets', () => {
  const a = requireFixture(read('reviewed-artifacts'), 'priorityArtifacts')
  assert.equal(Object.keys(a).length, 7)
  assert.deepEqual(a.artifact194.slot, ['SHOULDERS'])
  assert(a.artifact192.bonuses.givenSpell15)
  assert(!a.artifact192.bonuses.givenSpell26)
  assert(a.artifact195.bonuses.givenSpell26)
  for (const id of [210, 254]) {
    const b = required(
      Object.values(
        required(a['artifact' + id], 'opening artifact').bonuses,
      ).find((b) => b.type === 'ERA_FIXED_POWER_OPENING_SPELL'),
      'opening spell',
    )
    assert.equal(b.val, 50)
    assert.deepEqual(b.addInfo, [3, 0])
  }
  const policy = requireFixture(read('era-bridge-runtime'), 'dailyConversions')
    .artifacts['tum-era:artifact223']
  assert.equal(policy.dailyConversions.length, 5)
  assert(policy.dailyConversions.every((p) => !p.from.startsWith('goonk:')))
  assert.equal(
    Object.keys(requireFixture(read('native-artifacts'), 'installedArtifacts'))
      .length,
    56,
    'Existing artifact catalogue remains intact',
  )
})
test('New source banks have whole source rewards, original guardian slots and source assets', () => {
  const ids = [36, 39, 40, 42, 46, 54, 55, 58, 60],
    m = requireFixture(
      JSON.parse(fs.readFileSync('mod/tum-era/mod.json')),
      'registeredObjects',
    )
  for (const id of ids) {
    assert(m.objects.includes('config/objects/bank' + id + '.json'))
    const b = required(
      Object.values(
        requireFixture(read('objects/bank' + id), 'priorityBank')[
          'core:creatureBank'
        ].types,
      )[0],
      'bank',
    )
    assert.equal(b.rewards.length, id < 54 ? 4 : 1)
    assert(b.rewards.every((r) => r.guards.length))
    if (b.eraBankGuardSlots)
      assert(
        b.eraBankGuardSlots.every(
          (s, i, a) => s >= 0 && s < 7 && a.indexOf(s) === i,
        ),
      )
    assert(b.rewards.every((r) => r.guards.every((g) => g.amount > 0)))
  }
})
test('Crystal source chain preserves Topaz and Amethyst and completes Ruby, Emerald and Sapphire', () => {
  const d = {
    ...requireFixture(read('reviewed-crystal-chain'), 'reviewedCrystals'),
    ...requireFixture(read('complete-crystal-chain'), 'completedCrystals'),
  }
  assert.equal(d.eraCreature265.hitPoints, 350)
  assert.equal(d.eraCreature266.hitPoints, 550)
  assert.equal(d['core:crystalDragon'].hitPoints, 750)
  assert.equal(d.eraCreature267.hitPoints, 850)
  assert.equal(d.eraCreature268.hitPoints, 1000)
  assert.deepEqual(d.eraCreature265.upgrades, ['tum-era:eraCreature266'])
  assert.deepEqual(d.eraCreature266.upgrades, ['core:crystalDragon'])
  assert.deepEqual(d['core:crystalDragon'].upgrades, ['tum-era:eraCreature267'])
  assert.deepEqual(d.eraCreature267.upgrades, ['tum-era:eraCreature268'])
  assert(!d.eraCreature268.upgrades?.length)
  assert(
    Object.values(d.eraCreature266.abilities).some(
      (b) => b.type === 'MAGIC_RESISTANCE' && b.val === 20,
    ),
  )
})
test('Necromancy uses the exact six source identities through native skill and cloak thresholds', () => {
  const s = requireFixture(read('source-necromancy-skill'), 'necromancyRanks')[
    'core:necromancy'
  ]
  assert.deepEqual(
    (['basic', 'advanced', 'expert'] satisfies (keyof typeof s)[]).map(
      (k) => s[k].effects.power.subtype,
    ),
    [
      'core:skeleton',
      'core:skeletonWarrior',
      'third-upgrades:tumSkeletonKnight',
    ],
  )
  const c = requireFixture(read('source-necromancy-cloak'), 'necromancyCloak')[
    'core:cloakOfTheUndeadKing'
  ].bonuses
  assert.deepEqual(
    Object.values(c).map((b) => b.subtype),
    [
      'third-upgrades:tumGhoul',
      'third-upgrades:tumSpecter',
      'third-upgrades:tumLichKing',
    ],
  )
  assert.deepEqual(
    Object.values(c).map((b) => b.addInfo),
    [1, 2, 3],
  )
  assert(Object.values(c).every((b) => b.type === 'IMPROVED_NECROMANCY'))
})
test('Native specialist arithmetic follows source thresholds, rounding and health order', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-specialist-unit-'))
  try {
    const cpp = path.join(tmp, 'main.cpp'),
      bin = path.join(tmp, 'check')
    fs.writeFileSync(
      cpp,
      `#include "${path.resolve('work/vcmi-wasm/lib/era/EraSpecialistStats.h')}"\n#include <cassert>\nint main(){using namespace era_bridge;auto a=sourceSpecialistStats(1,1);assert(a.attackDefense==1&&a.damage==0&&a.healthPercent==10);assert(sourceSpecialistStats(6,3).attackDefense==1);assert(sourceSpecialistStats(7,3).attackDefense==2);auto b=sourceSpecialistStats(14,3);assert(b.attackDefense==3&&b.damage==1&&b.healthPercent==23);assert(sourceSpecialistStats(16,1).damage==1);assert(sourceSpecialistStats(15,2).damage==1);assert(sourceSpecialistStats(13,3).damage==1);assert(sourceSpecialistStats(12,4).damage==1);assert(sourceSpecialistStats(10,5).damage==1);assert(sourceSpecialistStats(7,6).damage==1);assert(sourceSpecialistStats(5,7).damage==1);assert(sourceSpecialistHealth(25,10)==27);assert(sourceSpecialistHealth(25,23)==30);assert(sourceSpecialistHealth(74,23)==91);assert(sourceSpecialistHealth(2147483647,2147483647)==2147483647);bool rejected=false;try{sourceSpecialistStats(1,8);}catch(...){rejected=true;}assert(rejected);}`,
    )
    execFileSync('c++', ['-std=c++17', '-fsanitize=undefined', cpp, '-o', bin])
    execFileSync(bin)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})
