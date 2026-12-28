import { expect, it } from 'vitest'

import { hostedGameLocation } from '../../generated/web/hosted-game-location.mjs'

const HOSTED_ENTRY =
  'https://example.test/preview/index.html?lang=fr#saved-game'
const GAME_ENTRY = 'https://example.test/preview/game.html?lang=fr#saved-game'
const ROOT_ENTRY = 'https://example.test/'
const ROOT_GAME = 'https://example.test/game.html'

it('preserves the hosting directory, query and fragment without mutating its input', () => {
  const page = new URL(HOSTED_ENTRY)

  const destination = hostedGameLocation(page)

  expect(destination.href).toBe(GAME_ENTRY)
  expect(page.href).toBe(HOSTED_ENTRY)
})

it('resolves a root landing page without adding a query or a fragment', () => {
  const page = new URL(ROOT_ENTRY)

  const destination = hostedGameLocation(page)

  expect(destination.href).toBe(ROOT_GAME)
})
