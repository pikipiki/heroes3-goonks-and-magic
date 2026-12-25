import typescriptParser from '@typescript-eslint/parser'
import { TSESLint } from '@typescript-eslint/utils'
import { expect, it } from 'vitest'
import { blankLines } from './blank-lines.mts'

const linter = new TSESLint.Linter()

function correct(code: string, ...options: 'test'[]): string {
  const configuration: TSESLint.FlatConfig.Config = {
    files: ['**/*.mts'],
    languageOptions: { parser: typescriptParser },
    plugins: { goonk: { rules: { blankLines } } },
    rules: { 'goonk/blankLines': ['error', ...options] },
  }

  return linter.verifyAndFix(code, configuration, {
    filename: 'scene.mts',
  }).output
}

it.each([
  ['a condition', 'if (open) {\n  close()\n}\nshow()'],
  ['a condition on one line', 'if (open) close()\nshow()'],
  ['a loop on values', 'for (const unit of units) {\n  show(unit)\n}\nshow()'],
  ['a loop on keys', 'for (const key in units) {\n  show(key)\n}\nshow()'],
  ['a counted loop', 'for (;;) {\n  show()\n}\nclose()'],
  ['a waiting loop', 'while (open) {\n  show()\n}\nclose()'],
  ['a repeated block', 'do {\n  show()\n} while (open)\nclose()'],
  ['a choice', 'switch (mode) {\n  default:\n}\nclose()'],
  ['a protected block', 'try {\n  show()\n} catch {}\nclose()'],
  ['a class', 'export class Scene {}\nshow()'],
  ['a function', 'function show() {}\nclose()'],
])('separates %s from what follows', (_name, code) => {
  const lineBreak = code.lastIndexOf('\n')

  expect(correct(code)).toBe(
    `${code.slice(0, lineBreak)}\n${code.slice(lineBreak)}`,
  )
})

it.each([
  ['a constant and a function', 'const size = 1\nconst show = () => size'],
  ['two function constants', 'const show = () => 1\nconst hide = () => 2'],
  ['a call and a function', 'show()\nexport function hide() {}'],
])('separates %s', (_name, code) => {
  expect(correct(code)).toBe(code.replace('\n', '\n\n'))
})

it.each([
  ['constants that follow each other', 'const size = 1\nconst name = `one`'],
  ['a constant used by the next condition', 'const open = 1\nif (open) show()'],
  ['a block that ends its parent', 'if (open) {\n  if (busy) show()\n}'],
  ['lines already separated', 'if (open) show()\n\nclose()'],
  [
    'the signatures of one function',
    'function read(id: number): void\nfunction read(id: string): void\nfunction read() {}',
  ],
])('keeps %s together', (_name, code) => {
  expect(correct(code)).toBe(code)
})

it('separates two blocks inside a choice and a function', () => {
  expect(
    correct(
      'function show() {\n  switch (mode) {\n    case 1:\n      if (open) close()\n      hide()\n  }\n}',
    ),
  ).toBe(
    'function show() {\n  switch (mode) {\n    case 1:\n      if (open) close()\n\n      hide()\n  }\n}',
  )
})

it('keeps a comment with the line it describes', () => {
  expect(correct('if (open) close() // now\nshow()')).toBe(
    'if (open) close() // now\n\nshow()',
  )
  expect(correct('if (open) close()\n// later\nshow()')).toBe(
    'if (open) close()\n\n// later\nshow()',
  )
})

it('separates statements written on one line', () => {
  expect(correct('if (open) {} show()')).toBe('if (open) {}\n\n show()')
})

it('leaves a leading semicolon with its own line', () => {
  expect(correct('if (open) close()\n;[one].map(show)')).toBe(
    'if (open) close()\n\n;[one].map(show)',
  )
})

it('leaves a blank line before a return that follows something', () => {
  expect(correct('function size() {\n  const one = 1\n  return one\n}')).toBe(
    'function size() {\n  const one = 1\n\n  return one\n}',
  )
  expect(correct('function size() {\n  return 1\n}')).toBe(
    'function size() {\n  return 1\n}',
  )
})

it('separates the steps of a test and keeps expectations together', () => {
  const steps = [
    'const user = setup()\nconst list = open()',
    'await user.click(list)\npublish()',
    'expect(list).toBe(1)\nawait expect(list).resolves.toBe(2)',
    'throw list',
  ]

  expect(correct(steps.join('\n'), 'test')).toBe(steps.join('\n\n'))
  expect(correct(steps.join('\n'))).toBe(steps.join('\n'))
})

it('separates a step that contains no call in a test', () => {
  expect(correct('const size = 1\ntotal = size', 'test')).toBe(
    'const size = 1\n\ntotal = size',
  )
})

it('leaves an empty choice and an empty block alone', () => {
  const code = 'switch (mode) {\n  case 1:\n  default:\n}'

  expect(correct(code)).toBe(code)
  expect(correct('{}')).toBe('{}')
})
