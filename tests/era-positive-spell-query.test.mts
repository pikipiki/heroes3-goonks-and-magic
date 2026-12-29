import test from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
test('sourcefloat>0 differs from integerrollchance for realDwarf/Thorgrim39/Unicorn inputs', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'positive-spell-query-'))
  try {
    fs.writeFileSync(
      dir + '/test.cpp',
      `#include "${path.resolve('work/vcmi-wasm/lib/era/EraStatusSelectors.h')}"\n#include <cassert>\nint main(){const float natural=static_cast<float>(1.0-40.0/100.0);const float hero=era_bridge::sourceHeroResistance(3,39,true,false,false,false);const float acceptance=static_cast<float>(double(natural)-double(hero));const float aura=static_cast<float>(1.0-20.0/100.0);assert(acceptance>0);assert(static_cast<float>(double(acceptance)*double(aura))>0);assert(era_bridge::sourceAccuracyPercent(acceptance,aura)==0);assert(era_bridge::sourceAccuracyPercent(1.0f,1.0f)==100);assert(!(static_cast<float>(double(-.01f)*double(aura))>0));}`,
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
