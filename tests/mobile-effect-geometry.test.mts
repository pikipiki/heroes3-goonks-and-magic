import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
test('Portrait spell images preserve target offsets at every board cell and tiled effects cover the field', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-effects-'))
  try {
    const binary = path.join(dir, 'test')
    execFileSync(
      process.env.CXX || 'c++',
      [
        '-std=c++17',
        '-Wall',
        '-Wextra',
        '-Werror',
        '-pedantic',
        '-fsanitize=address,undefined',
        'tests/native/MobileEffectGeometry.test.cpp',
        '-o',
        binary,
      ],
      { stdio: 'pipe' },
    )
    execFileSync(binary, [], { stdio: 'pipe' })
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
