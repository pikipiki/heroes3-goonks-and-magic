import { screen, waitFor } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { explainsReplacement } from '../../web/hosted-reconnect.mjs'
import {
  button,
  dialog,
  endPause,
  enterMatch,
  follow,
  idle,
  playable,
  prepareReconnection,
  refuseEntry,
  scene,
  seat,
  settle,
} from './hosted-reconnect-fixtures.mjs'
import {
  defaultPool,
  shortCode,
} from './hosted-turn-notifications-fixtures.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'

const order = new ArrayBuffer(15)

prepareReconnection()

it('recognises a relay that explains a replaced seat', () => {
  expect(explainsReplacement(playable)).toBe(true)
  expect(explainsReplacement({ playable: true })).toBe(false)
})

it('waits for the engine, then returns to the match without a gesture', async () => {
  const closedMenus = vi.fn()
  window.addEventListener('goonk-hosted-link-lost', closedMenus, { once: true })
  const runtime = follow()
  scene.sockets[0].drop(1006)
  await settle()
  expect(closedMenus).toHaveBeenCalledOnce()
  expect(fetch).not.toHaveBeenCalled()
  expect(dialog()).toBeNull()
  idle()
  await settle()
  const [address, options] = fetch.mock.calls[0]
  expect(address.origin + address.pathname).toBe(defaultPool)
  expect(options.headers.Authorization).toBe(`Bearer ${shortCode}`)
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  await vi.runOnlyPendingTimersAsync()
  await waitFor(() => expect(dialog()).toBeNull())
})

it('retries with growing pauses and names each obstacle', async () => {
  scene.answers = [
    new TypeError('Failed to fetch'),
    503,
    { poolStatus: 'busy' },
    { poolStatus: 'starting' },
    playable,
  ]
  const runtime = follow()
  idle()
  scene.page.lose()
  scene.sockets[0].drop(1006)
  await settle()
  expect(screen.getByRole('status').textContent).toContain('No internet')
  scene.page.regain()
  await settle()
  expect(screen.getByRole('status').textContent).toContain('was cut')
  await endPause(2000)
  expect(screen.getByRole('status').textContent).toContain('Another match')
  await endPause(4000)
  expect(screen.getByRole('status').textContent).toContain('preparing')
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  await endPause(8000)
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
})

it.each([
  ['the network returns', () => scene.page.regain()],
  ['the page returns', () => scene.page.show(true)],
])('retries at once when %s', async (_reason, signal) => {
  scene.answers = [503, playable]
  const runtime = follow()
  idle()
  scene.sockets[0].drop(1006)
  await settle()
  signal()
  await settle()
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
})

it('keeps waiting while the page stays hidden', async () => {
  scene.answers = [503, playable]
  const runtime = follow()
  idle()
  scene.sockets[0].drop(1006)
  await settle()
  scene.page.show(false)
  await settle()
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
})

it('explains a seat that the server cannot give back yet', async () => {
  scene.joining = refuseEntry
  follow({ language: 'fr' })
  idle()
  scene.sockets[0].drop(1006)
  await settle()
  expect(screen.getByRole('status').textContent).toContain('pendant un combat')
  scene.joining = enterMatch
  await endPause(1000)
  await vi.runOnlyPendingTimersAsync()
  await waitFor(() => expect(dialog()).toBeNull())
})

it('asks the player to check an order that was never confirmed', async () => {
  follow()
  idle()
  scene.sockets[0].send(order)
  scene.sockets[0].drop(1006)
  await settle()
  expect(screen.getByText('Connection restored')).toBeTruthy()
  await setupUser().click(button('Close'))
  await vi.runOnlyPendingTimersAsync()
  await waitFor(() => expect(dialog()).toBeNull())
  idle()
  scene.sockets[1].drop(1006)
  await settle()
  expect(fetch).toHaveBeenCalledTimes(2)
})

it('starts again from short pauses after a steady link', async () => {
  scene.answers = [503, playable]
  follow()
  idle()
  scene.sockets[0].drop(1006)
  await settle()
  await endPause(1000)
  scene.answers = [503]
  idle()
  vi.setSystemTime(Date.now() + 40_000)
  scene.sockets[1].drop(1006)
  await settle()
  expect(scene.limits.at(-1).duration).toBe(1000)
})

it('keeps pausing longer when the link never stays up', async () => {
  scene.answers = [503, playable]
  follow()
  idle()
  scene.sockets[0].drop(1006)
  await settle()
  await endPause(1000)
  scene.answers = [503]
  idle()
  scene.sockets[1].drop(1006)
  await settle()
  expect(scene.limits.at(-1).duration).toBe(2000)
})

it('does not watch a runtime that hides its sockets', () => {
  scene.sockets = []
  follow()
  scene.followed.stop()
  expect(fetch).not.toHaveBeenCalled()
})
