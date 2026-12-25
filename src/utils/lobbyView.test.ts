import { describe, expect, it } from 'vitest'
import { EMPTY_LOBBY } from '../browser/lobby-locks.mjs'
import { lobbyView } from './lobbyView'
import type { LobbyState } from '../browser/engine/lobby-schema.mjs'
import type { LobbyScreenState } from '../browser/lobby-locks.types.mjs'
import type { LobbyProgress } from './lobbyView.types'

const DRAGON_PASS = {
  index: 0,
  name: 'Dragon Pass',
  width: 144,
  height: 144,
  players: 5,
  humanSeats: 2,
  castleChoice: true,
}
const RIVER = { index: 1, name: 'River', width: 72, height: 72, players: 2 }
const RIVER_CHOICE = {
  index: 1,
  title: 'River',
  details: 'M · 2 joueurs · 1 humain · 1 ordinateur',
}
const HIDDEN = { index: 2, name: 'Goonks' }

const OPENED: LobbyState = {
  lobbyReady: true,
  maps: [DRAGON_PASS, RIVER, HIDDEN],
  selectedMap: 'Dragon Pass',
  selectedFaction: 3,
  difficulty: 2,
}
const SCREEN = { ...EMPTY_LOBBY, lobby: OPENED }
const RULE = { index: 4, value: 1 }

describe('the chosen scenario', () => {
  it('describes the scenario that the engine holds', () => {
    expect(lobbyView(SCREEN, false)).toMatchObject({
      scenarios: [{ title: 'Dragon Pass' }, { title: 'River' }],
      scenario: { index: 0, title: 'Dragon Pass' },
      scenarioName: 'Dragon Pass',
      scenarioDetails:
        'XL · 5 players · 1 human · 4 computers · Faction choice',
      scenarioBusy: false,
      selection: 'Dragon Pass',
      town: 3,
      difficulty: 2,
      progress: 'ready',
    })
  })

  it('shows the requested choices before the engine applies them', () => {
    const requested = {
      ...SCREEN,
      requestedScenario: 'River',
      requestedTown: 5,
      requestedDifficulty: 4,
    }

    expect(lobbyView(requested, true)).toMatchObject({
      scenario: RIVER_CHOICE,
      scenarioName: 'River',
      scenarioBusy: true,
      selection: 'Dragon Pass',
      town: 5,
      difficulty: 4,
      progress: 'selecting',
    })
  })

  it('describes a random map from its settings', () => {
    const lobby = {
      ...OPENED,
      customMap: true,
      selectedMap: 'Random map',
      customMapOptions: { players: 4, humans: 1, size: 36, levels: 2 },
    }

    expect(lobbyView({ ...SCREEN, lobby }, false)).toMatchObject({
      scenario: undefined,
      scenarioName: 'Random map',
      scenarioDetails: 'S · 4 players · 1 human · 3 computers',
      selection: 'Random map',
      randomMap: true,
    })
  })

  it('leaves the details empty when nothing describes the map', () => {
    const lobby = { lobbyReady: true, customMap: true }

    expect(lobbyView({ ...SCREEN, lobby }, false).scenarioDetails).toBe('')
    expect(lobbyView(EMPTY_LOBBY, false)).toMatchObject({
      scenarioDetails: '',
      scenarioName: '',
      difficulty: 1,
      towns: [],
      players: [],
    })
  })
})

const PROGRESSES: readonly (readonly [
  LobbyProgress,
  Partial<LobbyScreenState>,
])[] = [
  ['preparing', { generating: true }],
  ['preparing', { requestedRule: RULE }],
  ['failed', { failure: 'slow' }],
  ['loading', { lobby: { ...OPENED, lobbyReady: false } }],
  ['loading', { lobby: { lobbyReady: true, mapsLoading: true } }],
  ['empty', { lobby: { lobbyReady: true } }],
  ['applying', { requestedTown: 2 }],
  ['applying', { requestedDifficulty: 3 }],
  ['applying', { lobby: { ...OPENED, selectedMap: 'Goonks' } }],
]

describe('the progress of the lobby', () => {
  it.each(PROGRESSES)('is %s with %o', (progress, change) => {
    expect(lobbyView({ ...SCREEN, ...change }, false).progress).toBe(progress)
  })
})

describe('the WoG rules', () => {
  const lobby = {
    ...OPENED,
    wogOptionsEditable: true,
    wogOptions: [0, 0, 0, 0, 0, 0],
  }

  it('shows the requested value until the engine applies it', () => {
    expect(
      lobbyView({ ...SCREEN, lobby, requestedRule: RULE }, false).rules,
    ).toEqual({ values: [0, 0, 0, 0, 1, 0], status: 'pending' })
  })

  it('says when the engine did not answer', () => {
    expect(
      lobbyView({ ...SCREEN, lobby, ruleFailed: true }, false).rules,
    ).toEqual({ values: lobby.wogOptions, status: 'failed' })
  })

  it('leaves out the rules that cannot change', () => {
    expect(lobbyView({ ...SCREEN, lobby }, false).rules?.status).toBe('settled')
    expect(lobbyView(SCREEN, false).rules).toBeNull()
  })
})
