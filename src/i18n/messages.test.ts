import { expect, it } from 'vitest'
import english from './en.json'
import french from './fr.json'
import { readMessage } from './messages'

it('reads a message in the chosen language', () => {
  expect(readMessage('common.close', 'fr')).toBe('Fermer')
  expect(readMessage('common.close', 'en')).toBe('Close')
})

it('keeps the same sorted keys in both languages', () => {
  const keys = Object.keys(french)

  expect(Object.keys(english)).toEqual(keys)
  expect(keys).toEqual([...keys].sort())
})
