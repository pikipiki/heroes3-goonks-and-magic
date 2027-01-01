import { required } from '../../src/browser/required-value.mts'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const runner = vi.hoisted((): { calls: [string, string[]][] } => ({
  calls: [],
}))

vi.mock('node:child_process', () => ({
  execFileSync: (file: string, args: string[]) =>
    runner.calls.push([file, args]),
}))

const {
  checkNoLintAnnotations,
  findIncludeCycles,
  runCppQualityGate,
  runStandaloneSanitizerTests,
} = await import('../../scripts/cpp-quality-checks.mjs')

let workspace: string

const write = (relative: string, text = '') => {
  const target = path.join(workspace, relative)

  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, text)

  return target
}

const folder = (relative: string) => path.join(workspace, relative)

const logger = () => ({
  log: vi.fn<(message: string) => void>(),
  error: vi.fn<(message: string) => void>(),
})

beforeEach(() => {
  workspace = mkdtempSync(path.join(tmpdir(), 'goonk-cpp-test-'))
  runner.calls = []
})
afterEach(() => {
  rmSync(workspace, { recursive: true, force: true })
  vi.unstubAllEnvs()
})

it('lists NOLINT annotations in nested C++ sources only', () => {
  write('lib/clean.h', 'int value;\n')
  write('lib/nested/rules.hpp', 'int one; // NOLINTNEXTLINE\r\nint two;\n')
  write('lib/nested/notes.txt', '// NOLINT\n')
  write('server/main.cc', 'int main(); // NOLINT\n')
  write('server/extra.cpp', '// NOLINTBEGIN\n')

  const found = checkNoLintAnnotations([
    folder('lib'),
    folder('server'),
    folder('missing'),
  ])

  expect(
    found.map((entry) =>
      entry
        .split(path.sep)
        .join('/')
        .replace(/.*\/goonk-cpp-test-[^/]+\//, ''),
    ),
  ).toEqual([
    'lib/nested/rules.hpp:1',
    'server/extra.cpp:1',
    'server/main.cc:1',
  ])
  expect(checkNoLintAnnotations().length).toBe(0)
})

it('reports header include cycles once and ignores unknown headers', () => {
  write(
    'lib/first.h',
    '#include "second.h"\n#include <vector>\n#include "absent.h"\n',
  )
  write('lib/second.h', '  #include "first.h"\n')
  write('lib/leaf.h', '#include "shared.h"\n#include "other.h"\n')
  write('lib/other.h', '#include "shared.h"\n')
  write('lib/shared.h', '')

  const cycles = findIncludeCycles([folder('lib')])

  expect(cycles).toHaveLength(1)

  if (cycles[0] === undefined) {
    throw new Error('Missing call')
  }

  expect(cycles[0].map((item) => path.basename(item))).toEqual([
    'first.h',
    'second.h',
    'first.h',
  ])
  expect(findIncludeCycles()).toEqual([])
})

it('compiles and runs every standalone test with the sanitizers', () => {
  write('test/RulesStandalone.cpp')
  write('test/helper.cpp')

  expect(runStandaloneSanitizerTests(folder('test'), 'g++')).toBe(1)

  if (runner.calls[0] === undefined) {
    throw new Error('Missing call')
  }

  expect(runner.calls[0][0]).toBe('g++')
  expect(runner.calls[0][1]).toContain('-fsanitize=address,undefined')

  if (runner.calls[1] === undefined) {
    throw new Error('Missing call')
  }

  expect(path.basename(runner.calls[1][0])).toBe('RulesStandalone')

  vi.stubEnv('CXX', 'clang++-18')
  runStandaloneSanitizerTests(folder('test'))

  if (runner.calls[2] === undefined) {
    throw new Error('Missing call')
  }

  expect(runner.calls[2][0]).toBe('clang++-18')

  vi.stubEnv('CXX', '')

  expect(runStandaloneSanitizerTests()).toBeGreaterThan(0)

  const compilerCall = required(runner.calls.at(-2), 'compiler')

  expect(compilerCall[0]).toBe('clang++')
})

it('runs the gate and stops on the first failing check', () => {
  write('clean/rules.h')
  write('dirty/rules.h', '// NOLINT\n')
  write('loop/one.h', '#include "two.h"\n')
  write('loop/two.h', '#include "one.h"\n')
  write('test/RulesStandalone.cpp')

  const dirty = logger()

  expect(runCppQualityGate([], dirty, { roots: [folder('dirty')] })).toBe(1)

  if (dirty.error.mock.calls[0] === undefined) {
    throw new Error('Missing call')
  }

  expect(dirty.error.mock.calls[0][0]).toMatch(
    /^Forbidden NOLINT annotations:\n.*rules\.h:1$/,
  )

  const looping = logger()

  expect(
    runCppQualityGate([], looping, {
      roots: [folder('clean')],
      headerRoots: [folder('loop')],
    }),
  ).toBe(1)

  if (looping.error.mock.calls[0] === undefined) {
    throw new Error('Missing call')
  }

  expect(looping.error.mock.calls[0][0]).toMatch(
    /^Header include cycles detected:\n.*one\.h -> .*two\.h -> .*one\.h$/,
  )

  const clean = logger()
  const options = {
    roots: [folder('clean')],
    headerRoots: [folder('clean')],
    testDir: folder('test'),
  }

  expect(runCppQualityGate([], clean, options)).toBe(0)
  expect(runCppQualityGate(['--run-standalone'], clean, options)).toBe(0)
  expect(
    clean.log.mock.calls.map(
      (call) =>
        required(call[0].match(/(\d+) standalone/), 'standalone count')[1],
    ),
  ).toEqual(['0', '1'])
})
