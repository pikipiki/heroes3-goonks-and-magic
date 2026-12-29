import test from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
test('native bulk transfer conserves every creature, merges duplicates and retains the last hero unit', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-army-'))
  try {
    const bin = path.join(dir, 'test')
    execFileSync(process.env.CXX || 'c++', [
      '-std=c++17',
      '-Wall',
      '-Wextra',
      '-Werror',
      '-pedantic',
      '-fsanitize=address,undefined',
      'tests/native/ArmyBulkTransfer.test.cpp',
      '-o',
      bin,
    ])
    execFileSync(bin)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
