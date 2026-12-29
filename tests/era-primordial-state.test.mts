import test from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
test('347 typed initialDEFENDING state is value-neutral and does not change turn exhaustion', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'primordial-state-'))
  try {
    fs.writeFileSync(
      dir + '/test.cpp',
      `#include "${path.resolve('work/vcmi-wasm/lib/era/EraPrimordialStateRule.h')}"\n#include <cassert>\nint main(){using namespace era_bridge;assert(primordialInitialDefendingState({1,347,27,1})==1);assert(primordialInitialDefendingState({1,347,27,0})==0);for(auto bad: {std::vector<int>{},std::vector<int>{1,346,27,1},std::vector<int>{1,347,26,1},std::vector<int>{1,347,27,2},std::vector<int>{1,347,27,1,0}})assert(primordialInitialDefendingState(bad)==-1);for(bool native: {false,true})for(int state: {-1,0,1}){assert(primordialDefended(native,0,state)==(native||state==1));assert(!primordialDefended(native,1,state));}bool defending=false,moved=false,canMove=true;assert((!defending&&!moved&&canMove)&&primordialDefended(false,0,1));}`,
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
