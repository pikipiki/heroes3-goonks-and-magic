import { screen } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { FakeSocket } from './hosted-link-fixtures.mjs'
import {
  button,
  dialog,
  endPause,
  follow,
  idle,
  prepareReconnection,
  scene,
  seat,
  settle,
} from './hosted-reconnect-fixtures.mjs'
import { matchId } from './hosted-turn-notifications-fixtures.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'

prepareReconnection()

it('stops when another device takes the seat, until the player asks', async () => {
  const runtime = follow({ language: 'fr' })
  idle()
  scene.sockets[0].drop(4001)
  await settle()
  expect(screen.getByText('Partie ouverte ailleurs')).toBeTruthy()
  await vi.advanceTimersByTimeAsync(120_000)
  expect(fetch).not.toHaveBeenCalled()
  await setupUser().click(button('Reprendre ici'))
  await settle()
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
})

it('never chases another device behind a relay that gives no reason', async () => {
  scene.answers = [{ matchId, playable: true }]
  follow({ explained: false })
  idle()
  scene.sockets[0].drop(1006)
  await settle()
  expect(screen.getByText('Connection lost')).toBeTruthy()
  expect(fetch).not.toHaveBeenCalled()
  await setupUser().click(button('Resume match'))
  await settle()
  expect(fetch).toHaveBeenCalledOnce()
  scene.sockets[1].drop(1006)
  idle()
  await settle()
  expect(screen.getByText('Connection lost')).toBeTruthy()
  expect(fetch).toHaveBeenCalledOnce()
})

it('still recovers alone from a network failure behind that relay', async () => {
  const runtime = follow({ explained: false })
  idle()
  scene.page.lose()
  scene.sockets[0].drop(1006)
  await settle()
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
})

it('stops on an expired access', async () => {
  scene.answers = [401]
  follow()
  idle()
  scene.sockets[0].drop(1006)
  await settle()
  expect(screen.getByText('Match unavailable')).toBeTruthy()
  expect(fetch).toHaveBeenCalledOnce()
})

it('gives the choice back after ten minutes', async () => {
  scene.answers = [503]
  follow()
  idle()
  scene.sockets[0].drop(1006)
  await settle()
  vi.setSystemTime(Date.now() + 600_000)
  await endPause(1000)
  expect(screen.getByText('Connection lost')).toBeTruthy()
})

it('returns to the menu and closes a connection that is still opening', async () => {
  scene.joining = (listeners) => {
    scene.sockets.push(new FakeSocket())
    listeners.open(1)
  }
  follow()
  idle()
  scene.sockets[0].drop(1006)
  await settle()
  await setupUser().click(button('Return to menu'))
  await settle()
  expect(scene.sockets[1].close).toHaveBeenCalledOnce()
  expect(fetch).toHaveBeenCalledOnce()
})

it('closes a connection that opens after the player gave up', async () => {
  let late
  scene.joining = (listeners) => (late = listeners)
  follow()
  idle()
  scene.sockets[0].drop(1006)
  await settle()
  scene.followed.stop()
  await settle()
  scene.sockets.push(new FakeSocket())
  late.open(1)
  expect(scene.sockets[1].close).toHaveBeenCalledOnce()
})

it('gives up quietly while the engine is still busy', async () => {
  follow()
  scene.sockets[0].drop(1006)
  await settle()
  scene.followed.stop()
  idle()
  await settle()
  expect(fetch).not.toHaveBeenCalled()
  expect(dialog()).toBeNull()
})

it('shows no question once the player started another match', async () => {
  follow()
  scene.sockets[0].drop(4001)
  await settle()
  scene.followed.stop()
  idle()
  await settle()
  expect(dialog()).toBeNull()
})
