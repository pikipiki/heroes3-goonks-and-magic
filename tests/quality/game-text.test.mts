import { describe, expect, it } from 'vitest'
import { plainGameText } from '../../web/game-text.mjs'

describe('Native Heroes III text', () => {
  it('removes highlighting while preserving punctuation, accents, and line breaks', () => {
    expect(plainGameText('Le {Nid royal}\nCoût : {4 200 or}.')).toBe(
      'Le Nid royal\nCoût : 4 200 or.',
    )
  })

  it.each([
    [
      'a literal empty pair {} or an unclosed {phrase',
      'a literal empty pair {} or an unclosed {phrase',
    ],
    [0, '0'],
    [null, ''],
    [undefined, ''],
  ])(
    'preserves unhighlighted content and handles missing values (%s)',
    (value, label) => {
      expect(plainGameText(value)).toBe(label)
    },
  )
})
