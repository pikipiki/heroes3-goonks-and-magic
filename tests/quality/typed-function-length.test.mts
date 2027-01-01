import { Linter } from 'eslint'
import typescriptParser from '@typescript-eslint/parser'
import { expect, test } from 'vitest'
import {
  executableLengthProblems,
  lengthBlocks,
  lengthMessages,
  lengthView,
  typedFunctionLength,
} from './typed-function-length.mts'

const HEADER = `async function capture(
  browser: Browser,
  source: string,
  viewport: ScreenViewport,
  locale: InteractionLocale,
): Promise<TransferSample> {`
const BODY = '\n  inspect(viewport)'.repeat(78)
const LIMIT = HEADER + BODY + '\n}'
const GUARD = "\n  if (!browser) throw new Error('Missing browser')"
const LONGER = HEADER + GUARD + BODY + '\n}'
const NAME = 'work/browser-tests/transfer.mts'
const RULE = 'max-lines-per-function'

function violations(source: string, maximum = 80): string[] {
  const linter = new Linter()
  const messages = linter.verify(source, {
    languageOptions: { parser: typescriptParser },
    processor: typedFunctionLength,
    rules: {
      'no-debugger': 'error',
      'max-lines': ['error', { max: 300 }],
      [RULE]: [
        'error',
        { max: maximum, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
    },
  })

  return messages.map((message) => message.ruleId ?? message.message)
}

test('measures a wrapped signature at eighty lines in the harness and ESLint', () => {
  expect(executableLengthProblems(LIMIT)).toEqual([])
  expect(violations(LIMIT)).toEqual([])
  expect(violations(LIMIT, 79)).toContain(RULE)
  expect(executableLengthProblems(LONGER)).toHaveLength(1)
  expect(violations(LONGER)).toContain(RULE)
  expect(violations(LIMIT + '\ndebugger')).toEqual(['no-debugger'])
  expect(violations(LIMIT + '\ninspect()'.repeat(220))).toEqual(['max-lines'])
})

test('preserves independent function diagnostics and nested instructions', () => {
  const nested = '\nfunction another() {' + BODY + '\n  inspect()\n}'
  const long = 'function another() {' + BODY + '\n  inspect()\n}'
  const mixed = LIMIT + nested

  expect(violations(long)).toContain(RULE)
  expect(violations(mixed)).toContain(RULE)
  expect(executableLengthProblems(mixed)).toHaveLength(1)
  expect(violations(HEADER + nested + '\n}')).toContain(RULE)
  expect(violations('const current = 1')).toEqual([])
})

test.each([
  HEADER.replace('browser: Browser', 'browser'),
  HEADER.replace('source: string', 'source: string = load()'),
  HEADER.replace('source: string', '...source: string[]'),
  HEADER.replace('source: string', '/* source */ source: string'),
  HEADER.replace(
    'source: string',
    'sourceWithAnExtremelyLongNameThatCannotFitOnOneLine: string',
  ),
  HEADER.replace('capture(', 'capture<Type>('),
  HEADER.replace(': Promise<TransferSample>', ''),
  'function count(\n  total: number,\n): number {',
])('keeps headers outside the simple typed case unchanged for %s', (header) => {
  const source = header + BODY + '\n}'

  expect(lengthView(source)).toBe(source)
  expect(violations(source).length).toBeGreaterThan(0)
})

test('never uses stale input and rejects incomplete reports', () => {
  expect(lengthBlocks(LIMIT, NAME)).toEqual([LIMIT])
  expect(lengthMessages([[]], NAME)).toEqual([])
  expect(lengthMessages([[]], NAME)).toEqual([])
  expect(() => lengthMessages([], NAME)).toThrow()
  expect(() => lengthMessages([[], []], NAME)).toThrow()
  expect(violations(HEADER)).toHaveLength(1)
})
