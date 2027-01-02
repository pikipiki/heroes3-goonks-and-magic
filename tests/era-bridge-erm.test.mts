import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compileErmDefinitions } from '../scripts/era-bridge/erm.mjs'
const options = {
  source: 'upgrade.erm',
  resolveCreature: (id: number) => {
    const creatureNames: Record<number, string> = {
      154: 'wake-of-gods.level8units:bloodDragon',
      224: 'tum-era:redBonesDragon',
    }
    return creatureNames[id]
  },
  resolveTown: (id: number) => (id === 4 ? 'core:necropolis' : undefined),
  baselineTowns: {
    'core:necropolis': Array.from({ length: 7 }, () => ['a', 'b', 'c']),
  },
}
test('Original ERM upgrade and town assignment compile into definitions executed by native VCMI', () => {
  const input =
      'ZVSE2\n!#DC(RED)=224;\n!?FU(OnGameEnter);\n!!MA:U154/(RED);\n!!UN:T4/6/3/(RED);',
    out = compileErmDefinitions(input, options)
  if (out.creatures['wake-of-gods.level8units:bloodDragon'] === undefined) {
    throw new Error('Missing ERM definition')
  }
  if (out.factions['core:necropolis'] === undefined) {
    throw new Error('Missing ERM definition')
  }
  if (out.factions['core:necropolis'].town.creatures[6] === undefined) {
    throw new Error('Missing ERM definition')
  }
  if (options.baselineTowns['core:necropolis'][6] === undefined) {
    throw new Error('Missing ERM definition')
  }
  if (out.provenance.operations[1] === undefined) {
    throw new Error('Missing ERM definition')
  }
  assert.deepEqual(
    out.creatures['wake-of-gods.level8units:bloodDragon'].upgrades,
    ['tum-era:redBonesDragon'],
  )
  assert.equal(
    out.factions['core:necropolis'].town.creatures[6][3],
    'tum-era:redBonesDragon',
  )
  assert.equal(options.baselineTowns['core:necropolis'][6].length, 3)
  assert.equal(out.provenance.operations[1].line, 5)
})
test('Unsupported events, conditions and memory hooks fail at their source line', () => {
  for (const s of [
    '!?FU(OnEveryDay);',
    '!!if&(x)>0;',
    '!!UN:C1234/4/9;',
    '!!SN:E0x12345;',
  ])
    assert.throws(
      () => compileErmDefinitions(s, options),
      (e) => {
        if (typeof e !== 'object' || e === null) {
          throw new Error('Missing ERM error')
        }

        if (!('code' in e) || !('location' in e)) {
          throw new Error('Missing ERM error details')
        }

        return e.code === 'UNSUPPORTED_ERM' && e.location === 'upgrade.erm:1'
      },
    )
})
test('Unresolved IDs, sparse variant lists and cycles cannot enter a native mod', () => {
  assert.throws(() => compileErmDefinitions('!!MA:U154/999;', options), {
    code: 'UNRESOLVED_CREATURE',
  })
  assert.throws(() => compileErmDefinitions('!!UN:T4/6/4/224;', options), {
    code: 'SPARSE_TOWN_ROSTER',
  })
  assert.throws(
    () => compileErmDefinitions('!!MA:U154/224;\n!!MA:U224/154;', options),
    { code: 'UPGRADE_CYCLE' },
  )
})

test('A second command after a semicolon cannot disappear as a comment', () => {
  assert.throws(
    () => compileErmDefinitions('!!MA:U154/224; !!UN:C1234/4/9;', options),
    { code: 'UNSUPPORTED_ERM' },
  )
})

test('Sparse or unresolved baseline rosters cannot be copied into a native town', () => {
  const broken = {
    ...options,
    baselineTowns: {
      'core:necropolis': Array.from({ length: 7 }, () => ['a', undefined, 'c']),
    },
  }
  assert.throws(() => compileErmDefinitions('!!UN:T4/6/3/224;', broken), {
    code: 'MISSING_TOWN_BASELINE',
  })
})
