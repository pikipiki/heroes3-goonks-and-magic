import { expect, it, vi } from 'vitest'
import {
  commentGrowth,
  inventoryCppComments,
  runCppCommentRatchet,
} from '../../scripts/cpp-comment-ratchet.mjs'

const sources = {
  'work/vcmi-wasm/lib/era/Rules.h': '// keep\nint a; // keep\n',
  'work/vcmi-wasm/lib/era/Clean.h': 'int b;\n',
  'work/vcmi-wasm/lib/battle/Unit.h': '// upstream\n',
  'web/app.mjs': '// js\n',
}
const report = inventoryCppComments(
  Object.keys(sources),
  (name) => sources[name],
)
const baselineText = JSON.stringify(report)

const run = (options) => {
  const log = vi.fn()
  const writeBaseline = vi.fn()

  runCppCommentRatchet({ report, baselineText, log, writeBaseline, ...options })

  return { log, writeBaseline }
}

it('inventories only the ERA sources that hold comments', () => {
  expect(report.metrics).toEqual({
    files: 2,
    comments: 2,
    commentLines: 2,
    fullCommentOnlyLines: 1,
    toolingLines: 0,
  })
  expect(Object.keys(report.files)).toEqual(['work/vcmi-wasm/lib/era/Rules.h'])
  expect(Object.values(report.files['work/vcmi-wasm/lib/era/Rules.h'])).toEqual(
    [2],
  )
  expect(commentGrowth({ one: { hash: 3 } }, { one: { hash: 1 } })).toEqual([
    { file: 'one', fingerprint: 'hash', extra: 2 },
  ])
  expect(commentGrowth({ one: { hash: 1 } }, { one: { hash: 1 } })).toEqual([])
})

it('prints the inventory and records the first baseline once', () => {
  expect(run({ mode: 'inventory' }).log.mock.calls[0][0]).toContain(
    '"schema": 1',
  )

  const first = run({ mode: 'init', baselineText: null })

  expect(first.writeBaseline).toHaveBeenCalledWith(report)
  expect(first.log).toHaveBeenCalledWith(
    'Initial C++ comment baseline recorded: 2 comments.',
  )
  expect(() => run({ mode: 'init' })).toThrow('already exists')
  expect(() => run({ mode: 'reset' })).toThrow('Use inventory')
})

it('refuses added comments and stale baseline entries', () => {
  expect(run({}).log).toHaveBeenCalledWith(
    'PASS C++ comment ratchet: 2 existing comments; no additions.',
  )
  expect(() => run({ baselineText: null })).toThrow(
    'Invalid C++ comment baseline.',
  )
  expect(() =>
    run({ baselineText: JSON.stringify({ schema: 2, files: {} }) }),
  ).toThrow('Invalid')

  const empty = JSON.stringify({ ...report, files: {} })

  expect(() => run({ baselineText: empty })).toThrow(
    'New or changed C++ comments are forbidden',
  )

  const wider = JSON.stringify({
    ...report,
    files: { ...report.files, 'gone.h': { hash: 1 } },
  })

  expect(() => run({ baselineText: wider })).toThrow(
    'Removed C++ comments must also leave the baseline',
  )

  const shrunk = run({ mode: 'shrink', baselineText: wider })

  expect(shrunk.writeBaseline).toHaveBeenCalledWith(report)
  expect(shrunk.log).toHaveBeenCalledWith(
    'C++ comment baseline reduced: 1 entries.',
  )
})

it('only lets the committed baseline shrink against the base commit', () => {
  expect(run({ previousText: null }).log.mock.calls[0][0]).toBe(
    'Baseline bootstrap: no C++ reference at the supplied base commit.',
  )
  expect(run({ previousText: baselineText }).log).toHaveBeenCalledOnce()

  const smaller = JSON.stringify({ ...report, files: {} })

  expect(() => run({ previousText: smaller })).toThrow('may only shrink')
})

it('refuses a base commit whose baseline has no files', () => {
  expect(() => run({ previousText: '{}' })).toThrow(
    'Invalid C++ comment baseline at the base commit.',
  )
})
