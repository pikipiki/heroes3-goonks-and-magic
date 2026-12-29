import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  sourceDragonlingEvolutionPolicy,
  SOURCE_DRAGONLING_EVOLUTION_CONTRACT,
  DRAGONLING_EVOLUTION_PAIRS,
} from '../scripts/era-bridge/roster8/dragonling-evolution-source.mjs'
const actorContracts = Object.fromEntries(
  [341, 342, 343, 344, 345].map((id) => [
    id,
    {
      complete: true,
      nativeValidated: true,
      active: true,
      nativeId: 'tum-era:eraCreature' + id,
    },
  ]),
)
test('daily evolution requires all five actual contracts and explicit Reborn mode', () => {
  const opts = {
      contract: SOURCE_DRAGONLING_EVOLUTION_CONTRACT,
      rebornEnabled: false,
      actorContracts,
    },
    p = sourceDragonlingEvolutionPolicy(opts)
  assert.equal(p.minimumRank, 10)
  assert.deepEqual(
    p.pairs.map((p) => p.to),
    [
      'core:greenDragon',
      'core:redDragon',
      'core:fairieDragon',
      'core:rustDragon',
      'core:azureDragon',
    ],
  )
  assert.throws(
    () =>
      sourceDragonlingEvolutionPolicy({
        ...opts,
        actorContracts: {
          ...actorContracts,
          343: { ...actorContracts[343], nativeValidated: false },
        },
      }),
    /343/,
  )
  assert.throws(
    () =>
      sourceDragonlingEvolutionPolicy({ ...opts, rebornEnabled: undefined }),
    /Reborn/,
  )
  assert.equal(
    sourceDragonlingEvolutionPolicy({ ...opts, rebornEnabled: true })
      .rebornEnabled,
    true,
  )
  assert.equal(DRAGONLING_EVOLUTION_PAIRS.length, 5)
})
test('native source rank boundary, exact pairs and Reborn suppression under UBSan', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-evolution-rule-'))
  try {
    fs.writeFileSync(
      dir + '/x.cpp',
      `#include "${path.resolve('work/vcmi-wasm/lib/era/EraDragonlingEvolutionRule.h')}"\n#include <cassert>\nint main(){using E=era_bridge::DragonlingEvolutionRule;int to[]={26,82,134,135,132};for(int i=0;i<5;i++){assert(E::target(341+i,9)==-1);assert(E::target(341+i,10)==to[i]);assert(E::target(341+i,11)==to[i]);assert(E::target(341+i,10,true)==-1);}assert(E::target(340,11)==-1);assert(E::target(346,11)==-1);}`,
    )
    execFileSync('c++', [
      '-std=c++17',
      '-fsanitize=undefined',
      dir + '/x.cpp',
      '-o',
      dir + '/x',
    ])
    execFileSync(dir + '/x')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
