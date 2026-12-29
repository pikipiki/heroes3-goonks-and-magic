import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
test('Emerald ordering uses equipment then explicit cfg index and rejects ambiguous input', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tum-opening-order-'))
  try {
    const binary = path.join(dir, 'order')
    execFileSync(
      process.env.CXX || 'c++',
      [
        '-std=c++17',
        '-Wall',
        '-Wextra',
        '-Werror',
        '-pedantic',
        '-fsanitize=address,undefined',
        'tests/native/EraOpeningSpellOrder.test.cpp',
        '-o',
        binary,
      ],
      { stdio: 'pipe' },
    )
    execFileSync(binary, [], { stdio: 'pipe' })
    assert(fs.existsSync(binary))
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
