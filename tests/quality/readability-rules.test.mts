import { expect, it } from 'vitest'
import { readabilityProblems } from './readability.mts'

const SCENE = 'src/browser/scene.mts'
const SCENE_TEST = 'src/pages/Scene.test.tsx'
const NESTED_CALLBACKS =
  'open(() => { show(() => { close(() => { done() }) }) })'

it.each([
  [
    'a Set built from a filtered and mapped list',
    'const ids = new Set(units.filter(isAlive).map(idOf))',
  ],
  [
    'an array spread around a Set and a map',
    'const ids = [...new Set(units.map(idOf))]',
  ],
  [
    'three calls in a row',
    'const names = units.filter(isAlive).map(nameOf).toSorted()',
  ],
  [
    'an object rebuilt from its entries',
    'const costs = Object.fromEntries(Object.entries(prices).map(double))',
  ],
  [
    'a list searched inside the callbacks of two others',
    'const cells = rows.map((row) => row.filter((cell) => cell.some(isFree)))',
  ],
])('asks for a name between the steps of %s', (_name, code) => {
  expect(readabilityProblems(code, SCENE)).toEqual(['goonk/namedSteps'])
})

it.each([
  ['two steps', 'const names = units.filter(isAlive).map(nameOf)'],
  ['a text joined at the end', "const text = units.map(nameOf).join(', ')"],
  ['a Set of a mapped list', 'const ids = new Set(units.map(idOf))'],
  ['an empty Map', 'const heroes = new Map()'],
  ['a list of values', 'const sizes = [36, , 72]'],
  [
    'steps prepared inside a function of their own',
    'const rows = units.filter(isAlive).map((unit) => { const known = unit.spells.filter(isKnown)\nreturn known })',
  ],
  ['a method chosen at run time', 'units[method](idOf).other(idOf)'],
  ['a call on the result of another call', 'read().size(units)'],
])('accepts %s', (_name, code) => {
  expect(readabilityProblems(code, SCENE)).toEqual([])
})

it.each([
  ['[...known].includes(spell)', 'const known = new Set(spells)'],
  ['[...known].indexOf(spell)', 'const known = new Set(spells)'],
  ['Array.from(known).includes(spell)', 'const known = new Set(spells)'],
  ['[...known].includes(spell)', 'declare const known: ReadonlySet<number>'],
])('asks the Set directly instead of %s', (search, declaration) => {
  expect(readabilityProblems(`${declaration}\n;${search}`, SCENE)).toEqual([
    'goonk/setMembership',
  ])
})

it('finds the Set given to a function', () => {
  const code =
    'function isKnown(known: Set<number>) { return [...known].includes(1) }'

  expect(readabilityProblems(code, SCENE)).toEqual(['goonk/setMembership'])
})

it.each([
  ['the Set itself', 'const known = new Set(spells)\nknown.has(spell)'],
  ['a list', 'const known = [1]\n;[...known].includes(1)'],
  ['a list with a type', 'declare const known: List\n;[...known].includes(1)'],
  ['a value from elsewhere', '[...document.children].includes(menu)'],
  ['an unknown name', '[...known].includes(spell)'],
  ['two lists', '[...known, ...other].includes(spell)'],
  ['one value', '[known].includes(spell)'],
  ['a converted list', 'Array.from(known, idOf).includes(spell)'],
  ['a text', "name.includes('Goonk')"],
  ['a destructured value', 'const { known } = book\n;[...known].includes(1)'],
])('accepts a search in %s', (_name, code) => {
  expect(readabilityProblems(code, SCENE)).toEqual([])
})

it.each([
  'units.filter(Boolean)',
  'units.some(Boolean)',
  'units.filter((unit) => unit)',
])('asks for the condition behind %s', (code) => {
  expect(readabilityProblems(code, SCENE)).toEqual(['goonk/explicitPredicates'])
})

it.each([
  'units.filter((unit) => unit !== null)',
  'units.filter(isAlive)',
  'units.filter(({ alive }) => alive)',
  'units.filter((unit) => other)',
  'units.map(Boolean)',
  'units.filter()',
])('accepts the condition of %s', (code) => {
  expect(readabilityProblems(code, SCENE)).toEqual([])
})

it('refuses a hidden conversion to a boolean', () => {
  expect(readabilityProblems('const ready = !!state', SCENE)).toEqual([
    'no-implicit-coercion',
  ])
})

it('limits the callbacks inside callbacks, except in tests', () => {
  expect(readabilityProblems(NESTED_CALLBACKS, SCENE)).toEqual([
    'max-nested-callbacks',
  ])
  expect(readabilityProblems(NESTED_CALLBACKS, SCENE_TEST)).toEqual([])
})
