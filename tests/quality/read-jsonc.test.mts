import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { parseJsonc, readJsonc } from '../../scripts/era-bridge/read-jsonc.mjs'

test('keeps literal comment delimiters, escaped quotes and commas inside text', () => {
  const label = 'a"b\\c // path /* block */ , ] , }'
  const encoded = JSON.stringify(label)
  const input =
    '\uFEFF{ // heading\r\n "label":' +
    encoded +
    ', "levels":[1,/* x\n y */ 2, ], } // end'

  expect(parseJsonc(input)).toEqual({ label, levels: [1, 2] })
})

test('preserves newlines and the treatment of an unfinished final comment', () => {
  expect(parseJsonc('1/* note')).toBe(1)
  expect(parseJsonc('1// note\n')).toBe(1)
  expect(() => parseJsonc('1,')).toThrow(SyntaxError)
  expect(() => parseJsonc('"unfinished')).toThrow(SyntaxError)
  expect(() => parseJsonc('[1,,]')).toThrow(SyntaxError)
})

test('reads the active combat settings from disk', () => {
  const filename = new URL(
    '../../work/vcmi-wasm/config/gameConfig.json',
    import.meta.url,
  )
  const settings = readJsonc(fileURLToPath(filename))

  expect(settings).toHaveProperty('settings.combat')
})
