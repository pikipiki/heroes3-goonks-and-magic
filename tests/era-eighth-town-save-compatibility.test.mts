import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
test('old seven-tier stocks preserve all amounts/alternatives and the independent Dungeon Portal, once only', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'era-town8-save-'))
  try {
    const cpp = path.join(dir, 'test.cpp'),
      binary = path.join(dir, 'test')
    fs.writeFileSync(
      cpp,
      `#include <cassert>\n#include <cstdint>\n#include <utility>\n#include <vector>\n#include "${path.resolve('work/vcmi-wasm/lib/era/EraEighthTownSaveRule.h')}"\nusing Row=std::pair<std::uint32_t,std::vector<int>>;using Rows=std::vector<Row>;int main(){Rows seven;for(int i=0;i<7;i++)seven.push_back({std::uint32_t(31-i*3),{100+i,200+i}});for(auto faction:era_bridge::originalEighthTownFactions){Rows old=seven;const bool dungeon=faction=="core:dungeon";if(dungeon)old.push_back({123,{42,99}});const auto before=old;assert(era_bridge::restoreOriginalEighthTownStock(old,faction,8,dungeon));assert(old.size()==(dungeon?9:8));for(int i=0;i<7;i++)assert(old[i]==seven[i]);assert(old[7]==Row{});if(dungeon)assert(old[8]==before[7]);const auto migrated=old;assert(!era_bridge::restoreOriginalEighthTownStock(old,faction,8,dungeon));assert(old==migrated);}Rows emptyPortal=seven;emptyPortal.push_back({});assert(era_bridge::restoreOriginalEighthTownStock(emptyPortal,"core:dungeon",8,true));assert(emptyPortal.size()==9&&emptyPortal[7]==Row{}&&emptyPortal[8]==Row{});for(auto key:{"goonk:goonk","other:eightTown"}){auto rows=seven;assert(!era_bridge::restoreOriginalEighthTownStock(rows,key,8,false));assert(rows==seven);}for(auto tiers:{0u,7u,9u}){auto rows=seven;assert(!era_bridge::restoreOriginalEighthTownStock(rows,"core:castle",tiers,false));assert(rows==seven);}Rows dungeon=seven;dungeon.push_back({123,{42}});auto saved=dungeon;assert(!era_bridge::restoreOriginalEighthTownStock(dungeon,"core:dungeon",7,true));assert(dungeon==saved);auto abnormal=seven;abnormal.pop_back();saved=abnormal;assert(!era_bridge::restoreOriginalEighthTownStock(abnormal,"core:castle",8,false));assert(abnormal==saved);auto unexpectedPortal=seven;saved=unexpectedPortal;assert(!era_bridge::restoreOriginalEighthTownStock(unexpectedPortal,"core:castle",8,true));assert(unexpectedPortal==saved);}\n`,
    )
    const build = spawnSync(
      'clang++',
      [
        '-std=c++17',
        '-fsanitize=undefined',
        '-fno-sanitize-recover=all',
        cpp,
        '-o',
        binary,
      ],
      { encoding: 'utf8' },
    )
    assert.equal(build.status, 0, build.stderr)
    const run = spawnSync(binary, [], { encoding: 'utf8' })
    assert.equal(run.status, 0, run.stderr)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
