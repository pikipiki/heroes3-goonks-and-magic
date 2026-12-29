import { expect, it } from 'vitest'
import {
  analyzeCppComments,
  cppCommentScope,
  scanCppComments,
} from '../../scripts/cpp-comment-scan.mjs'

const values: (source: string) => (string | number)[][] = (source) =>
  scanCppComments(source).map((comment) => [
    comment.type,
    comment.value,
    comment.startLine,
    comment.endLine,
  ])

it('limits the scope to the ERA C++ sources', () => {
  expect(cppCommentScope.test('work/vcmi-wasm/lib/era/Rules.h')).toBe(true)
  expect(
    cppCommentScope.test('work/vcmi-wasm/server/era/nested/Pool.cpp'),
  ).toBe(true)
  expect(
    cppCommentScope.test('work/vcmi-wasm/test/era/RulesStandalone.cc'),
  ).toBe(true)
  expect(cppCommentScope.test('work/vcmi-wasm/lib/battle/Unit.h')).toBe(false)
  expect(cppCommentScope.test('work/vcmi-wasm/lib/era/notes.md')).toBe(false)
})

it('ignores comment markers inside literals', () => {
  const source = [
    'const char * url = "http://x/*y*/"; // first',
    "char slash = '/'; char quote = '\\''; int big = 16'777'216; // second",
    'auto raw = R"tag(// not a comment )" still)tag"; auto wide = u8R"(/* no */)";',
    'auto plain = "escaped \\" // still string"; int x = a/b; // third',
  ].join('\n')

  expect(values(source)).toEqual([
    ['line', ' first', 1, 1],
    ['line', ' second', 2, 2],
    ['line', ' third', 4, 4],
  ])
})

it('reads block, continued and unterminated comments', () => {
  expect(
    values('/* one\n two */ int a; // tail \\\n continued\nint b;'),
  ).toEqual([
    ['block', ' one\n two ', 1, 2],
    ['line', ' tail \\\n continued', 2, 3],
  ])
  expect(values('int a; /* open')).toEqual([['block', ' open', 1, 1]])
  expect(values('int a; // end')).toEqual([['line', ' end', 1, 1]])
  expect(values('auto raw = R"tag(never closed')).toEqual([])
  expect(values('auto bad = R"tag no paren // seen')).toEqual([])
  expect(values("char open = 'x\nint b; // after")).toEqual([
    ['line', ' after', 2, 2],
  ])
  expect(values('int fooR = 1; auto text = fooR"(// x)"; // real')).toEqual([
    ['line', ' real', 1, 1],
  ])
})

it('measures comment lines and tooling directives', () => {
  const source =
    '// NOLINT keeps\nint a; // mixed\n/* SPDX-License-Identifier: MIT */\n// plain\n// plain\n'
  const analyzed = analyzeCppComments(source)

  expect(analyzed.metrics).toEqual({
    comments: 5,
    commentLines: 5,
    fullCommentOnlyLines: 4,
    toolingLines: 2,
  })
  expect(Object.values(analyzed.counts).sort()).toEqual([1, 1, 1, 2])
  expect(analyzeCppComments('int a;').metrics.comments).toBe(0)
})
