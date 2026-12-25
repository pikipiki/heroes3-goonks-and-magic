import { expect, it } from 'vitest'
import { lobbyMessage } from './lobbyMessage'

it('describes how far the lobby is', () => {
  expect(lobbyMessage('loading', null)).toBe('setup.loadingScenarios')
  expect(lobbyMessage('ready', null)).toBe('setup.ready')
})

it('explains why the random map did not start', () => {
  expect(lobbyMessage('failed', 'launch')).toBe('randomMap.launchFailed')
  expect(lobbyMessage('failed', 'slow')).toBe('randomMap.startedTooSlowly')
  expect(lobbyMessage('failed', null)).toBe('randomMap.preparationFailed')
})
