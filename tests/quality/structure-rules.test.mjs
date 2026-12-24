import { expect, it } from 'vitest'
import { structureProblems } from './code-structure.mjs'

const scene = 'src/browser/scene.mts'
const component = 'src/components/Scene/Scene.tsx'

it.each([
  ['a method', 'const scene = { open() {} }'],
  ['an arrow function', 'const scene = { open: () => 1 }'],
  ['a function expression', 'const scene = { open: function () {} }'],
])('refuses %s written in an object', (_name, code) => {
  expect(structureProblems(code, scene)).toEqual(['goonk/namedFunctions'])
})

it.each([
  ['the name of a function', 'const scene = { open, close: hide }'],
  ['a function given to a call', 'units.map((unit) => unit.size)'],
])('accepts %s', (_name, code) => {
  expect(structureProblems(code, scene)).toEqual([])
})

it.each(['interface SceneProps {}', 'type SceneProps = string'])(
  'asks for a types file beside the component for %s',
  (code) => {
    expect(structureProblems(code, component)).toEqual([
      'goonk/typesBesideComponent',
    ])
    expect(
      structureProblems(code, component.replace('tsx', 'types.ts')),
    ).toEqual([])
    expect(
      structureProblems(code, component.replace('tsx', 'test.tsx')),
    ).toEqual([])
    expect(structureProblems(code, scene)).toEqual([])
  },
)
