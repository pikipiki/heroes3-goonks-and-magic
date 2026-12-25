import { expect, it } from 'vitest'
import { readabilityProblems } from './readability.mts'

const VIEW = 'src/utils/sceneView.tsx'

function problemsOf(statements: string): string[] {
  return readabilityProblems(`function view() { ${statements} }`, VIEW)
}

it.each([
  ['two steps', 'return units.filter(isAlive).map(nameOf)'],
  [
    'a list prepared inside a callback',
    'return counts(maps.flatMap((scenario) => seats(scenario).map(sizeOf)))',
  ],
  [
    'three groups of conditions',
    'return (ready && open) || (busy ? first : last)',
  ],
])('asks to prepare a return with %s', (_name, statement) => {
  expect(problemsOf(statement)).toEqual(['goonk/simpleReturns'])
})

it.each([
  ['nothing', 'return'],
  ['one step', 'return units.map(nameOf)'],
  ['a list of conditions of the same kind', 'return ready && open && turn'],
  ['two groups of conditions', 'return ready && (open || busy)'],
  ['an element', 'return <List>{units.filter(isAlive).map(show)}</List>'],
  [
    'a function that prepares its own values',
    'return units.map((unit) => { const known = unit.spells.filter(isKnown)\nreturn known })',
  ],
])('accepts a return with %s', (_name, statement) => {
  expect(problemsOf(statement)).toEqual([])
})

it.each([
  ['a call', 'return { size: clamp(size) }'],
  ['a comparison', 'return { underground: levels === 2 }'],
  ['a choice', 'return { size: known ? size : other }'],
  ['a text with values', 'return { label: `${name} ${count}` }'],
  ['a position read at run time', 'return { size: sizes[index] }'],
  ['a call inside another object', 'return { map: { size: clamp(size) } }'],
  ['a call spread in the object', 'return { ...readState() }'],
])('asks for a constant before returning %s', (_name, statement) => {
  expect(problemsOf(statement)).toEqual(['goonk/plainReturnedObjects'])
})

it.each([
  ['names', 'return { size, underground }'],
  ['a name under another key', 'return { size: mapSize }'],
  ['a fixed value', "return { kind: 'ready', count: 0 }"],
  ['a property already prepared', 'return { size: map.size, ...state.view }'],
  ['an object of names', 'return { map: { size, underground } }'],
])('accepts an object made of %s', (_name, statement) => {
  expect(problemsOf(statement)).toEqual([])
})
