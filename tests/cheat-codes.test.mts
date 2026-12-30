import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cheatCodes, cheatObstacle } from '../web/cheat-codes.mjs'

test('Cheats respect game options, turns and selected targets', () => {
  const ready = { cheatReady: true, cheatsAllowed: true }
  const hero = cheatCodes.find((x) => x.target === 'hero'),
    town = cheatCodes.find((x) => x.target === 'town'),
    player = cheatCodes.find((x) => x.target === 'player')

  if (player === undefined) {
    throw new Error('Expected fixture value')
  }

  assert.equal(cheatObstacle(player, ready), null)

  if (player === undefined) {
    throw new Error('Expected fixture value')
  }

  assert.equal(
    cheatObstacle(player, { ...ready, cheatsAllowed: false }),
    'disabled',
  )

  if (player === undefined) {
    throw new Error('Expected fixture value')
  }

  assert.equal(
    cheatObstacle(player, { ...ready, cheatReady: false }),
    'notReady',
  )

  if (hero === undefined) {
    throw new Error('Expected fixture value')
  }

  assert.equal(cheatObstacle(hero, ready), 'needsHero')

  if (hero === undefined) {
    throw new Error('Expected fixture value')
  }

  assert.equal(cheatObstacle(hero, { ...ready, heroName: 'Gardien' }), null)

  if (town === undefined) {
    throw new Error('Expected fixture value')
  }

  assert.equal(cheatObstacle(town, ready), 'needsTown')

  if (town === undefined) {
    throw new Error('Expected fixture value')
  }

  assert.equal(cheatObstacle(town, { ...ready, townName: 'Goonkbourg' }), null)
})
