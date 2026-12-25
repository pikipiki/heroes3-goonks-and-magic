import { describe, expect, it } from 'vitest'
import { EMPTY_LOBBY, lobbyLocks } from '../../generated/web/lobby-locks.mjs'
import type { LobbyScreenState } from '../../src/browser/lobby-locks.types.mjs'

const READY: LobbyScreenState = {
  ...EMPTY_LOBBY,
  lobby: { lobbyReady: true, selectedMap: 'Dragon Pass' },
}
const OPEN = {
  scenario: false,
  town: false,
  difficulty: false,
  players: false,
  rules: false,
  start: false,
  leave: false,
  generate: false,
}
const HELD = {
  scenario: true,
  town: true,
  difficulty: true,
  players: true,
  rules: true,
  start: true,
  leave: false,
  generate: true,
}

describe('what the player can change', () => {
  it('opens every control once the engine is ready', () => {
    expect(lobbyLocks(READY)).toEqual(OPEN)
  })

  it('holds everything but the way out until then', () => {
    expect(lobbyLocks(EMPTY_LOBBY)).toEqual(HELD)
  })

  it('keeps the way out closed while a random map is prepared', () => {
    expect(lobbyLocks({ ...READY, generating: true })).toEqual({
      ...HELD,
      leave: true,
    })
  })

  it('leaves the players free while a rule changes', () => {
    const requestedRule = { index: 4, value: 1 }

    expect(lobbyLocks({ ...READY, requestedRule })).toEqual({
      ...HELD,
      players: false,
      leave: true,
    })
  })

  it('leaves the other settings free while the difficulty changes', () => {
    expect(lobbyLocks({ ...READY, requestedDifficulty: 3 })).toEqual({
      ...OPEN,
      difficulty: true,
      start: true,
      generate: true,
    })
  })

  it.each([{ requestedScenario: 'River' }, { requestedTown: 5 }])(
    'leaves the difficulty free with %o',
    (request) => {
      expect(lobbyLocks({ ...READY, ...request })).toEqual({
        ...HELD,
        difficulty: false,
      })
    },
  )

  it.each([undefined, 'Goonks'])('cannot start the map %s', (selectedMap) => {
    const lobby = { lobbyReady: true, ...(selectedMap && { selectedMap }) }

    expect(lobbyLocks({ ...READY, lobby })).toEqual({
      ...OPEN,
      start: true,
      generate: true,
    })
  })
})
