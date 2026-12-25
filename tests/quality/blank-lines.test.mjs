import typescriptParser from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import { blankLines } from './blank-lines.mjs'

const linter = new Linter()
const configuration = (...options) => ({
  files: ['**/*.mts'],
  languageOptions: { parser: typescriptParser },
  plugins: { goonk: { rules: { blankLines } } },
  rules: { 'goonk/blankLines': ['error', ...options] },
})
const corrected = (code) =>
  linter.verifyAndFix(code, configuration(), { filename: 'scene.mts' }).output
const correctedTest = (code) =>
  linter.verifyAndFix(code, configuration('test'), { filename: 'scene.mts' })
    .output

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
  const cut = code.lastIndexOf('\n')
  expect(corrected(code)).toBe(`${code.slice(0, cut)}\n${code.slice(cut)}`)
})

it.each([
  ['a constant and a function', 'const size = 1\nconst show = () => size'],
  ['two function constants', 'const show = () => 1\nconst hide = () => 2'],
  ['a call and a function', 'show()\nexport function hide() {}'],
])('separates %s', (_name, code) => {
  expect(corrected(code)).toBe(code.replace('\n', '\n\n'))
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
  expect(corrected(code)).toBe(code)
})

it('separates two blocks inside a choice and a function', () => {
  expect(
    corrected(
      'function show() {\n  switch (mode) {\n    case 1:\n      if (open) close()\n      hide()\n  }\n}',
    ),
  ).toBe(
    'function show() {\n  switch (mode) {\n    case 1:\n      if (open) close()\n\n      hide()\n  }\n}',
  )
})

it('keeps a comment with the line it describes', () => {
  expect(corrected('if (open) close() // now\nshow()')).toBe(
    'if (open) close() // now\n\nshow()',
  )
  expect(corrected('if (open) close()\n// later\nshow()')).toBe(
    'if (open) close()\n\n// later\nshow()',
  )
})

it('separates statements written on one line', () => {
  expect(corrected('if (open) {} show()')).toBe('if (open) {}\n\n show()')
})

it('leaves a leading semicolon with its own line', () => {
  expect(corrected('if (open) close()\n;[one].map(show)')).toBe(
    'if (open) close()\n\n;[one].map(show)',
  )
})

it('leaves a blank line before a return that follows something', () => {
  expect(corrected('function size() {\n  const one = 1\n  return one\n}')).toBe(
    'function size() {\n  const one = 1\n\n  return one\n}',
  )
  expect(corrected('function size() {\n  return 1\n}')).toBe(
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

  expect(correctedTest(steps.join('\n'))).toBe(steps.join('\n\n'))
  expect(corrected(steps.join('\n'))).toBe(steps.join('\n'))
})
