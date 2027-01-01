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

test('shows executable changes after removing annotations from the offer', () => {
  const prior = 'function readFile(path) { return read(path) }'
  const changed =
    "function readFile(path: string): string { return read(path, 'utf8') }"
  const diagnostic = erasedModuleDifference(prior, changed)

  expect(diagnostic).toContain('return read(path)')
  expect(diagnostic).toContain("return read(path, 'utf8')")
  expect(diagnostic).not.toContain('path: string')
  expect(sameErasedModule(prior, changed)).toBe(false)
})

test('locates changes after typed arrow parameters without altering the comparison', () => {
  const prior =
    'const pass = value => value; const empty = () => true; const path = read(file)'
  const typed =
    'const pass = (value: string) => value; const empty = () => true; const path = read(file)'
  const changed = typed.replace('read(file)', "read(file, 'utf8')")

  expect(erasedModuleDifference(prior, typed)).toBeUndefined()
  expect(erasedModuleDifference(prior, changed)).toContain("read(file, 'utf8')")
  expect(sameErasedModule(prior, changed)).toBe(false)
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

test('ignores parentheses around the same complete await expression', () => {
  const prior = 'const ready = await launch() === selected'
  const formatted = 'const ready: boolean = (await launch()) === selected'
  const regrouped = 'const ready = await (launch() === selected)'
  const different = 'const ready = (await restart()) === selected'

  expect(sameErasedModule(prior, formatted)).toBe(true)
  expect(sameErasedModule(prior, regrouped)).toBe(false)
  expect(sameErasedModule(prior, different)).toBe(false)
  expect(sameErasedModule(prior, 'const ready = launch() === selected')).toBe(
    false,
  )
})

test('preserves access order and optional chaining across await', () => {
  const before = 'const result = (await read()).value'
  const after = 'const result = await read().value'
  const chained = 'const result = (await read())?.part.name'
  const separated = 'const result = ((await read())?.part).name'

  expect(sameErasedModule(before, after)).toBe(false)
  expect(sameErasedModule(chained, separated)).toBe(false)
})
