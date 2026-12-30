import { expect, it, vi } from 'vitest'
import {
  collectLineCoverage,
  compareCoverage,
  relativeSource,
  runCoverageCheck,
} from '../../scripts/cpp-coverage-ratchet.mjs'

const fileEntry: (
  filename: string,
  percent: number,
) => { filename: string; summary: { lines: { percent: number } } } = (
  filename,
  percent,
) => ({
  filename,
  summary: { lines: { percent } },
})

const exportOf: (
  ...files: ReturnType<typeof fileEntry>[]
) => Parameters<typeof collectLineCoverage>[0][number] = (...files) => ({
  data: [{ files }],
})

it('keeps the vcmi-wasm relative sources and ignores the tests', () => {
  expect(relativeSource('C:\\ci\\work\\vcmi-wasm\\lib\\era\\Rules.h')).toBe(
    'lib/era/Rules.h',
  )
  expect(relativeSource('/usr/include/vector')).toBeNull()

  const coverage = collectLineCoverage([
    exportOf(
      fileEntry('/ci/work/vcmi-wasm/lib/era/Rules.h', 40),
      fileEntry('/ci/work/vcmi-wasm/test/era/RulesStandalone.cpp', 100),
      fileEntry('/usr/include/vector', 10),
    ),
    exportOf(fileEntry('/ci/work/vcmi-wasm/lib/era/Rules.h', 60)),
    exportOf(fileEntry('/ci/work/vcmi-wasm/lib/era/Rules.h', 50)),
    {},
    { data: [{}] },
  ])

  expect([...coverage]).toEqual([['lib/era/Rules.h', 60]])
})

it('ratchets known files and requires 80 % on new files', () => {
  const coverage = new Map([
    ['lib/era/Old.h', 21.895],
    ['lib/era/Lower.h', 50],
    ['lib/era/New.h', 79],
    ['lib/era/Fresh.h', 80],
  ])
  const baseline = { 'lib/era/Old.h': 21.9, 'lib/era/Lower.h': 60 }

  expect(compareCoverage(coverage, baseline)).toEqual([
    'lib/era/Lower.h: 50.00 % < 60 %',
    'lib/era/New.h: 79.00 % < 80 %',
  ])
})

it('reads the baseline and exports, then reports the result', () => {
  const files = {
    'baseline.json': JSON.stringify({ 'lib/era/Rules.h': 90 }),
    'rules.json': JSON.stringify(
      exportOf(fileEntry('/ci/work/vcmi-wasm/lib/era/Rules.h', 95)),
    ),
    'drop.json': JSON.stringify(
      exportOf(fileEntry('/ci/work/vcmi-wasm/lib/era/Other.h', 10)),
    ),
  }

  const read: (path: keyof typeof files) => string = (path) => files[path]

  const log = { log: vi.fn(), error: vi.fn() }

  expect(runCoverageCheck(['baseline.json', 'rules.json'], read, log)).toBe(
    true,
  )
  expect(log.log).toHaveBeenCalledWith('lib/era/Rules.h: 95.00 %')
  expect(runCoverageCheck(['baseline.json', 'drop.json'], read, log)).toBe(
    false,
  )
  expect(log.error).toHaveBeenCalledWith(
    'FAIL C++ coverage lib/era/Other.h: 10.00 % < 80 %',
  )
})

it('refuses a baseline or an export that is not an object', () => {
  const files = { empty: 'null', valid: '{}' }

  const run: (paths: (keyof typeof files)[]) => boolean = (paths) =>
    runCoverageCheck(paths, (path) => files[path], console)

  expect(() => run(['empty', 'valid'])).toThrow(
    'Invalid C++ coverage baseline.',
  )
  expect(() => run(['valid', 'empty'])).toThrow('Invalid C++ coverage export.')
})
