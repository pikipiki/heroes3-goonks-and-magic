import { expect, it } from 'vitest'
import { readabilityProblems } from './readability.mts'

const SIZE = 'export interface Size { readonly width: number }'

it.each([
  ['src/browser/campaign-pictures.mts', SIZE],
  ['src/browser/engine/state-store.mts', 'type Listener = () => void'],
  ['src/scripts/site-files.mts', SIZE],
  ['src/hooks/useLastShown.ts', SIZE],
  ['src/utils/marketView.ts', SIZE],
])('asks to move the types of %s', (file, code) => {
  expect(readabilityProblems(code, file)).toEqual(['goonk/typesInOwnFile'])
})

it.each([
  ['a file of types', 'src/browser/campaign-pictures.types.mts', SIZE],
  ['a view with its types', 'src/utils/marketView.types.ts', SIZE],
  ['a declaration', 'src/browser/engine-globals.d.mts', SIZE],
  ['a test', 'src/utils/marketView.test.ts', SIZE],
  ['a quality tool', 'tests/quality/readability.mts', SIZE],
  [
    'a type read from its schema',
    'src/browser/engine/market-schema.mts',
    'export type MarketState = Infer<typeof marketSchema>',
  ],
])('accepts the types of %s', (_name, file, code) => {
  expect(readabilityProblems(code, file)).toEqual([])
})
