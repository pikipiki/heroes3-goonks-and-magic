import { expect, test } from 'vitest'
import { choose } from './cli.mjs'

test('unit path accepts yes', () => {
  expect(choose('yes')).toBe('accepted')
})
