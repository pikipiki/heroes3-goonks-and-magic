import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
test('source inverted ranges keep LOW, Bless HIGH, Curse LOW-minus-expert; UBSan', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'emerald-endpoints-'))
  try {
    fs.writeFileSync(
      dir + '/test.cpp',
      `#include "${path.resolve('work/vcmi-wasm/lib/era/EraEmeraldDamageRangeRule.h')}"\n#include <cassert>\n#include <cstdint>\nint main(){using era_bridge::sourceEmeraldInvertedDamage;for(int min=2;min<100;++min)for(int max=1;max<min;++max){auto normal=sourceEmeraldInvertedDamage(min,max,false,0,false,0);assert(normal.first==min&&normal.second==min);auto bless=sourceEmeraldInvertedDamage(min,max,true,0,false,0);assert(bless.first==max&&bless.second==max);auto expertBless=sourceEmeraldInvertedDamage(min,max,true,1,false,0);assert(expertBless.first==max+1);auto curse=sourceEmeraldInvertedDamage(min,max,false,0,true,0);assert(curse.first==min);auto expertCurse=sourceEmeraldInvertedDamage(min,max,false,0,true,1);assert(expertCurse.first==min-1);auto both=sourceEmeraldInvertedDamage(min,max,true,1,true,1);assert(both.first==max+1);}assert(sourceEmeraldInvertedDamage(2,1,false,0,true,50).first==1);assert(sourceEmeraldInvertedDamage(INT32_MAX,1,false,0,false,0).first==INT32_MAX);assert(sourceEmeraldInvertedDamage(INT32_MAX,1,true,INT32_MAX,false,0).first==int64_t(INT32_MAX)+1);}`,
    )
    execFileSync('c++', [
      '-std=c++17',
      '-fsanitize=undefined',
      '-fno-sanitize-recover=all',
      dir + '/test.cpp',
      '-o',
      dir + '/test',
    ])
    execFileSync(dir + '/test')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test(
  'all six source Eyes have the exact independently added endpoints',
  { skip: !process.env.TUM_SOURCE },
  () => {
    for (const [id, min, max] of [
      [273, 1, 0],
      [274, 0, 1],
      [275, 2, 0],
      [276, 0, 2],
      [277, 2, 2],
      [278, 5, 5],
    ]) {
      const cfg = fs.readFileSync(
          process.env.TUM_SOURCE + '/Data/artifacts/' + id + '.cfg',
          'utf8',
        ),
        low = Number(/^DamageMin=(\d+)/m.exec(cfg)?.[1] || 0),
        high = Number(/^DamageMax=(\d+)/m.exec(cfg)?.[1] || 0)
      assert.deepEqual([low, high], [min, max])
    }
  },
)
