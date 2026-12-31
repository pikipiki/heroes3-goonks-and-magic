import { expect, test } from 'vitest'

import {
  erasedModuleDifference,
  sameErasedJsxModule,
  sameErasedModule,
} from './check-erased-module.mts'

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
  expect(sameErasedModule('a * b / c', '(a * b) / c')).toBe(true)
  expect(sameErasedModule('a * b / c', 'a * (b / c)')).toBe(false)
  expect(sameErasedModule('() => value = 2', '() => (value = 2)')).toBe(true)
  expect(
    sameErasedModule('export const value = 1', 'export const value = 2'),
  ).toBe(false)
})

test('accepts parentheses around a conditional with the same branches', () => {
  const original = 'choice => choice ? loadFirst() : loadSecond()'
  const formatted = 'choice => (choice ? loadFirst() : loadSecond())'
  const changed = 'choice => (choice ? loadSecond() : loadFirst())'

  expect(sameErasedModule(original, formatted)).toBe(true)
  expect(sameErasedModule(original, changed)).toBe(false)
})

test('accepts a tuple contract around a literal without losing evaluation order', () => {
  const original = 'export const rows = [[label(), record()]].map(present)'
  const typed =
    'export const rows = ([[label(), record()]] satisfies [string, Entry][]).map(present)'
  const reordered =
    'export const rows = ([[record(), label()]] satisfies [Entry, string][]).map(present)'

  expect(sameErasedModule(original, typed)).toBe(true)
  expect(sameErasedModule(original, reordered)).toBe(false)
})

test('erases JSX annotations while preserving the rendered expressions', () => {
  const original = 'export const Card = ({ label }) => <button>{label}</button>'
  const typed =
    'export const Card = ({ label }: { label: string }) => <button>{label}</button>'
  const changed = typed.replace('{label}', '{label.trim()}')

  expect(sameErasedJsxModule(original, typed)).toBe(true)
  expect(sameErasedJsxModule(original, changed)).toBe(false)
})

test('ignores JSX indentation but preserves inline whitespace and text', () => {
  const original = 'export const Card = () => <div><i />\n  <b /></div>'
  const formatted = 'export const Card = () => (\n<div><i />\n\t<b /></div>\n)'
  const space = 'export const Card = () => <div><i /> <b /></div>'
  const changedText = 'export const Card = () => <div><i />x<b /></div>'

  expect(sameErasedJsxModule(original, formatted)).toBe(true)
  expect(sameErasedJsxModule(original, space)).toBe(false)
  expect(sameErasedJsxModule(original, changedText)).toBe(false)
})

test('describes a changed literal without changing the equivalence decision', () => {
  const original = "export const route = 'Saves/Quest'"
  const typed = "export const route: string = 'Saves/Quest'"
  const changed = typed.replace('Quest', 'Other')
  const diagnostic = erasedModuleDifference(original, changed)

  expect(erasedModuleDifference(original, typed)).toBeUndefined()
  expect(diagnostic).toContain('Saves/Quest')
  expect(diagnostic).toContain('Saves/Other')
  expect(sameErasedModule(original, changed)).toBe(false)
})

test('keeps logical operands and short-circuit order through formatting', () => {
  const prior = 'ready() || active() && visible()'
  const formatted = 'ready() || (active() && visible())'
  const regrouped = '(ready() || active()) && visible()'
  const reordered = 'ready() || (visible() && active())'
  const changed = 'ready() || (active() || visible())'

  expect(sameErasedModule(prior, formatted)).toBe(true)
  expect(sameErasedModule(prior, regrouped)).toBe(false)
  expect(sameErasedModule(prior, reordered)).toBe(false)
  expect(sameErasedModule(prior, changed)).toBe(false)
})
