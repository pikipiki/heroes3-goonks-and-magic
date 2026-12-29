import { expect, test } from 'vitest'

import { sameErasedModule } from './check-erased-module.mts'

test('erases annotations and ignores formatting trivia', () => {
  const original = "export const message = (value) => ['hello', value];"
  const formatted =
    'export const message = (value: string) => ["hello", value,]\n'

  expect(sameErasedModule(original, formatted)).toBe(true)
})

test('normalizes only approved import extensions', () => {
  const original = "import { value } from './dependency.mjs'"
  const renamed = "import { value } from './dependency.mts'"
  const approved = new Map([['./dependency.mts', './dependency.mjs']])

  expect(sameErasedModule(original, renamed, approved)).toBe(true)
  expect(sameErasedModule(original, renamed)).toBe(false)
})

test('detects changed runtime values and optional chain boundaries', () => {
  const original = 'export const value = input?.value.trim()'
  const regrouped = 'export const value = (input?.value).trim()'

  expect(sameErasedModule(original, regrouped)).toBe(false)
  expect(
    sameErasedModule('export const value = 1', 'export const value = 2'),
  ).toBe(false)
})
