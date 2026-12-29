import test from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
test('source339 toxic list, guaranteed Acid19 and3/101 paralysis use exact independent predicates', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sulfide-rule-'))
  try {
    fs.writeFileSync(
      dir + '/test.cpp',
      `#include "${path.resolve('work/vcmi-wasm/lib/era/EraSulfideDragonRule.h')}"\n#include "${path.resolve('work/vcmi-wasm/lib/era/EraAcidAttack.h')}"\n#include <cassert>\nint main(){using R=era_bridge::SulfideDragonRule;for(int s=0;s<100;++s)assert(R::toxicSpell(s)==(s==71||s==73||s==74||s==80));assert(!R::toxicSpell(75));for(int r=1;r<=R::acidProcUpper;++r)assert(era_bridge::AcidAttack::succeeds(r));int n=0;for(int r=0;r<=100;++r)n+=R::paralysis(r);assert(n==3);assert(R::regenerationChance==50);int expected[]={0,0,0,0,25,50,75,125,250,250,250};for(int i=0;i<11;++i)assert(R::regeneration[i]==expected[i]);}`,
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
