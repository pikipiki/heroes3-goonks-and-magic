import * as postcss from 'postcss'
import { expect, test, vi } from 'vitest'
import {
  additionalHiddenDeclarations,
  isHiddenDeclaration,
  isHiddenStyleText,
} from './dom-visibility.mjs'

vi.mock(
  'postcss',
  async (
    importOriginal: () => Promise<typeof postcss>,
  ): Promise<typeof postcss> => {
    const actual = await importOriginal()

    return { ...actual, parse: vi.fn(actual.parse) }
  },
)

test('recognizes only the documented property and value pairs', (): void => {
  expect(isHiddenDeclaration('display', 'none')).toBe(true)
  expect(isHiddenDeclaration('contentVisibility', 'hidden')).toBe(true)
  expect(isHiddenDeclaration('display', 'hidden')).toBe(false)
  expect(isHiddenDeclaration('toString', 'hidden')).toBe(false)
  expect(isHiddenStyleText('COLOR: red; DISPLAY: NONE;')).toBe(true)
  expect(isHiddenStyleText('opacity: 0; visibility: visible')).toBe(false)
})

test('rejects non-string input and invalid CSS syntax', (): void => {
  for (const value of [null, undefined, 0, {}, ['display: none']]) {
    expect(isHiddenStyleText(value)).toBe(false)
  }

  expect(isHiddenStyleText('display: none; {')).toBe(false)
})

test('propagates unexpected parser failures without swallowing them', (): void => {
  const failure = new Error('unexpected parser failure')
  const parser = vi.mocked(postcss.parse).mockImplementationOnce((): never => {
    throw failure
  })

  try {
    expect(() => isHiddenStyleText('display: none')).toThrow(failure)
  } finally {
    parser.mockReset()
  }
})

test('reports added root and nested declarations but ignores visible changes', (): void => {
  const before = '@media (min-width: 20px) { .sample { color: red; } }'
  const after = `display: none;
@media (min-width: 20px) {
  .sample { color: blue; visibility: hidden; }
  .other { display: grid; }
}`

  expect(additionalHiddenDeclarations(before, after, 'sample.css')).toEqual([
    {
      key: JSON.stringify([[], 'display', 'none']),
      scope: '',
      property: 'display: none',
      line: 1,
    },
    {
      key: JSON.stringify([
        ['@media (min-width: 20px)', '.sample'],
        'visibility',
        'hidden',
      ]),
      scope: '@media (min-width: 20px) › .sample',
      property: 'visibility: hidden',
      line: 3,
    },
  ])
})
