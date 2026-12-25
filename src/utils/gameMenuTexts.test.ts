import { expect, it } from 'vitest'
import {
  autosaveText,
  enemyMovementHelp,
  movementHealth,
  soundHealth,
  statusText,
} from './gameMenuTexts'
import type { AutosaveStatus } from '../browser/autosave.mjs'
import type { MenuMovement } from '../browser/game-menu-state.types.mjs'
import type { MenuSound } from '../browser/menu-sound.mjs'

const SAVED_AT = Date.UTC(2026, 11, 4, 10)
const AUTOSAVE: AutosaveStatus = {
  phase: 'waiting',
  lastSaved: null,
  error: undefined,
  pending: false,
  interval: 10_000,
  deferred: false,
}
const SOUND: MenuSound = {
  muted: false,
  pending: null,
  ready: true,
  phase: 'running',
}
const MOVEMENT: MenuMovement = {
  moveTime: 150,
  hideEnemyMoves: false,
  ready: true,
  pending: false,
}

it.each<[Partial<AutosaveStatus> | null, RegExp]>([
  [null, /^Auto-save: every 10 seconds$/u],
  [{ phase: 'error', error: 'Disk full' }, /^Autosave : Disk full$/u],
  [{ phase: 'saving' }, /^Autosaving…$/u],
  [{ deferred: true }, /^Battle in progress: autosave deferred$/u],
  [{ deferred: true, lastSaved: SAVED_AT }, /· last saved at \d\d:00:00$/u],
  [{ lastSaved: SAVED_AT }, /^Autosave : \d\d:00:00 · 10-second interval$/u],
  [{}, /waiting for safe state$/u],
])('describes the automatic save %j', (status, text) => {
  expect(autosaveText(status && { ...AUTOSAVE, ...status }, 'en')).toMatch(text)
})

it('writes the time of the last save in French', () => {
  expect(autosaveText({ ...AUTOSAVE, lastSaved: SAVED_AT }, 'fr')).toMatch(
    /^Sauvegarde automatique : \d\d:00:00 · cycle 10 s$/u,
  )
})

it('joins the news of the menu and its detail', () => {
  expect(statusText(null, 'en')).toBe('')
  expect(statusText({ news: null, detail: 'Disk full' }, 'en')).toBe(
    'Disk full',
  )
  expect(statusText({ news: 'saved', detail: '' }, 'en')).toBe('Game saved.')
  expect(statusText({ news: 'codeSent', detail: 'vcmimap' }, 'en')).toBe(
    'Code sent to the engine: vcmimap',
  )
})

it('explains the state of the sound', () => {
  expect(soundHealth({ ...SOUND, muted: true }, {})).toBe('soundHealth.muted')
  expect(soundHealth({ ...SOUND, phase: 'paused' }, {})).toBe(
    'soundHealth.paused',
  )
  expect(soundHealth({ ...SOUND, phase: 'closed' }, {})).toBe(
    'soundHealth.closed',
  )
  expect(soundHealth({ ...SOUND, phase: 'loading' }, {})).toBe(
    'soundHealth.loading',
  )
  expect(soundHealth(SOUND, { soundVolume: 0, musicVolume: 0 })).toBe(
    'soundHealth.silent',
  )
  expect(soundHealth(SOUND, { soundVolume: 0, musicVolume: 1 })).toBe(
    'soundHealth.ready',
  )
})

it('explains the movement settings', () => {
  expect(enemyMovementHelp(MOVEMENT)).toBe('mapSettings.enemyShown')
  expect(enemyMovementHelp({ ...MOVEMENT, moveTime: 0 })).toBe(
    'mapSettings.enemyInstant',
  )
  expect(enemyMovementHelp({ ...MOVEMENT, hideEnemyMoves: true })).toBe(
    'mapSettings.enemyHidden',
  )
  expect(movementHealth({ ...MOVEMENT, ready: false })).toBe(
    'mapSettings.loading',
  )
  expect(movementHealth({ ...MOVEMENT, pending: true })).toBe(
    'mapSettings.applying',
  )
  expect(movementHealth(MOVEMENT)).toBe('mapSettings.saved')
})
