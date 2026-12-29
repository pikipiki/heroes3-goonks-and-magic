import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
test('Amethyst current-manager creature power supersedes intermediate3 with exact kind/exception/CFG rules', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'source-spell-power-'))
  try {
    const cpp = dir + '/x.cpp',
      bin = dir + '/x'
    fs.writeFileSync(
      cpp,
      `#include "${path.resolve('work/vcmi-wasm/lib/era/EraSourceCreatureSpellPower.h')}"\n#include <cassert>\nint main(){using P=era_bridge::SourceCreatureSpellPower;for(int spell:{24,25,37,50,57,59}){assert(P::overrides(1,spell));assert(P::overrides(-1,spell));assert(!P::overrides(2,spell));assert(!P::overrides(4,spell));}for(int spell=70;spell<=80;spell++)assert(!P::overrides(1,spell));assert(!P::overrides(1,62));for(int source:{269,278,331,332,350}){assert(P::forSource(source).apply(1)==1);assert(P::forSource(source).apply(4)==4);assert(P::forSource(source).apply(7)==7);}assert(P::forSource(134).apply(4)==20);assert(P::forSource(258).apply(4)==41);assert(P::forSource(258).apply(7)==71);assert(P::forSource(218).apply(7)==6);assert(P::forSource(346).apply(7)==95);assert(P::forSource(347).apply(7)==160);assert(P::forSource(352).apply(7)==0);assert(P::commander(1,false)==1);assert(P::commander(7,false)==2);assert(P::commander(30,false)==8);assert(P::commander(30,true)==30);assert((P{10,1,1}.apply(0xffffffffu)==-9));}`.replace(
        '#include <cassert>',
        '#include <cassert>\n#include <initializer_list>',
      ),
    )
    execFileSync('c++', [
      '-std=c++17',
      '-Wall',
      '-Wextra',
      '-Werror',
      '-pedantic',
      '-fsanitize=undefined',
      cpp,
      '-o',
      bin,
    ])
    execFileSync(bin)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
