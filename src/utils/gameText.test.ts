import { expect, it } from 'vitest'
import { fillMessage, formatAmount } from './gameText'

it('writes amounts the way each language does', () => {
  expect(formatAmount(12500, 'en')).toBe('12,500')
  expect(formatAmount(12500, 'fr')).toBe('12\u202f500')
})

it('places a value inside a sentence', () => {
  expect(fillMessage('Requires a level {value} hero.', 4)).toBe(
    'Requires a level 4 hero.',
  )
  expect(fillMessage('Ready', '$&')).toBe('Ready')
})
