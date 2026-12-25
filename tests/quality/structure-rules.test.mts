import { expect, it } from 'vitest'
import { structureProblems } from './code-structure.mts'

const SCENE = 'src/browser/scene.mts'
const COMPONENT = 'src/components/Scene/Scene.tsx'

it.each([
  ['a method', 'const scene = { open() {} }'],
  ['an arrow function', 'const scene = { open: () => 1 }'],
  ['a function expression', 'const scene = { open: function () {} }'],
])('refuses %s written in an object', (_name, code) => {
  expect(structureProblems(code, SCENE)).toEqual(['goonk/namedFunctions'])
})

it.each([
  ['the name of a function', 'const scene = { open, close: hide }'],
  ['a function given to a call', 'units.map((unit) => unit.size)'],
])('accepts %s', (_name, code) => {
  expect(structureProblems(code, SCENE)).toEqual([])
})

it.each(['interface SceneProps {}', 'type SceneProps = string'])(
  'asks for a types file beside the component for %s',
  (code) => {
    expect(structureProblems(code, COMPONENT)).toEqual([
      'goonk/typesBesideComponent',
    ])
    expect(
      structureProblems(code, COMPONENT.replace('tsx', 'types.ts')),
    ).toEqual([])
    expect(
      structureProblems(code, COMPONENT.replace('tsx', 'test.tsx')),
    ).toEqual([])
    expect(structureProblems(code, SCENE)).toEqual([])
  },
)

it.each([
  ['export const SIZE = 1', ['goonk/onlyTypes']],
  ["import { size } from './size'", ['goonk/onlyTypes']],
  ["import type { Size } from './size'", []],
  ['export type Size = number', []],
])('keeps only types in a types file: %s', (code, problems) => {
  expect(structureProblems(code, 'src/pages/Scene.types.ts')).toEqual(problems)
  expect(structureProblems(code, 'src/browser/scene.types.mts')).toEqual(
    problems,
  )
  expect(structureProblems(code, 'src/pages/Scene.ts')).toEqual([])
})
