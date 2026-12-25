import { afterEach, expect, it, vi } from 'vitest'
import { readLobby } from '../../generated/web/engine/state-check.mjs'

const LOBBY = {
  lobbyReady: true,
  maps: [{ index: 0, name: 'Dragon Pass', castleChoice: true }],
  selectedMap: 'Dragon Pass',
  factions: [{ id: 9, name: 'Goonk', key: 'goonk:goonk' }],
  players: [{ color: 0, name: 'Red', faction: 9, incomePercent: 100 }],
  wogOptions: [0, 1],
}

afterEach(() => {
  vi.unstubAllGlobals()
})

it('keeps what the lobby shows and leaves the rest out', () => {
  expect(readLobby({ ...LOBBY, mode: 'lobby', turn: false })).toEqual(LOBBY)
})

it('reports a state that the lobby cannot show', () => {
  const report = vi.fn()

  vi.stubGlobal('reportError', report)

  expect(readLobby({ ...LOBBY, players: [{ color: 'red' }] })).toBeNull()
  expect(report).toHaveBeenCalled()
})
