import { expect, it } from 'vitest'
import { readabilityProblems } from './readability.mts'

const VIEW = 'src/utils/sceneView.tsx'

it.each([
  [
    'a choice between two values',
    'const chosen = size !== undefined && KNOWN_SIZES.includes(size) ? size : other',
  ],
  ['a long test', 'if (ready && open && turn) { show() }'],
  ['a value given to a call', 'show(ready || (open && turn))'],
  ['an attribute', 'const view = <Button disabled={busy || !turn || !open} />'],
  [
    'an element displayed after three conditions',
    'const view = <Box>{ready && open && turn && <Menu />}</Box>',
  ],
])('asks for a named condition in %s', (_name, code) => {
  expect(readabilityProblems(code, VIEW)).toEqual(['goonk/namedConditions'])
})

it.each([
  ['a condition with a name', 'const isOpen = ready && open && turn'],
  ['a choice on one condition', 'const chosen = isKnown ? size : other'],
  ['a choice between two default values', 'show(ready ? size ?? 1 : other)'],
  ['a short test', 'if (ready && open) { show() }'],
  [
    'an element displayed after two conditions',
    'const view = <Box>{ready && open && <Menu />}</Box>',
  ],
  ['a function that answers', 'units.filter(({ a, b, c }) => a && b && c)'],
  ['a chain of default values', 'show(first ?? second ?? third)'],
])('accepts %s', (_name, code) => {
  expect(readabilityProblems(code, VIEW)).toEqual([])
})
