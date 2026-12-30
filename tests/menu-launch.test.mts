import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMenuLaunch, restartLaunchURL } from '../web/menu-launch.mjs'
test('A stalled opening becomes a recoverable error instead of a looping loader', () => {
  let now = 0
  const changes = [],
    launch = createMenuLaunch({
      clock: () => now,
      onChange: (x) => changes.push(x),
    })
  assert(launch.begin(20, 'menu'))
  assert.equal(launch.begin(23, 'menu'), false)
  now = 25000
  launch.tick()
  if (launch.pending === null) {
    throw new Error('Expected fixture value')
  }

  assert(launch.pending.failed)
  assert.equal(changes.length, 2)
  launch.tick()
  assert.equal(changes.length, 2)
  launch.observe({ mode: 'lobby', lobbyReady: true })
  assert.equal(launch.pending, null)
})
test('Native connection and late menu snapshots keep a single pending launch', () => {
  const l = createMenuLaunch()
  l.begin(23, 'menu')
  l.observe({ mode: 'connecting' })
  assert(l.pending)
  l.observe({ mode: 'menu' })
  assert(l.pending)
  l.observe({ mode: 'load', lobbyReady: false })
  assert(l.pending)
  l.observe({ mode: 'load', lobbyReady: true })
  assert.equal(l.pending, null)
})
test('Native error dialogs are shown and stop the loading indicator', () => {
  const l = createMenuLaunch()
  l.begin(20, 'menu')
  l.observe({ mode: 'dialog' })
  assert.equal(l.pending, null)
})
test('Explicit retries start fresh without losing hosting path or user preferences', () => {
  for (const [action, key] of [
    [20, 'new-game'],
    [23, 'choose-save'],
    [47, 'new-campaign'],
  ] satisfies [number, string][]) {
    const u = new URL(
      restartLaunchURL(
        'https://example.org/heroes/game.html?mobile=1&choose-save=1&new-game=1',
        action,
      ),
    )
    assert.equal(u.pathname, '/heroes/game.html')
    assert.equal(u.searchParams.get('mobile'), '1')
    if (key === undefined) {
      throw new Error('Expected fixture value')
    }

    assert.equal(u.searchParams.get(key), '1')
    assert.equal([...u.searchParams].length, 2)
  }
})

test('A reconnect opened by session recovery also has a bounded wait', () => {
  let now = 0
  const l = createMenuLaunch({ clock: () => now })
  l.observe({ mode: 'connecting', launchAction: 23 })
  if (l.pending === null) {
    throw new Error('Expected fixture value')
  }

  assert.equal(l.pending.action, 23)
  now = 25000
  l.tick()
  if (l.pending === null) {
    throw new Error('Expected fixture value')
  }

  assert(l.pending.failed)
})

test('Completing a campaign mission can reconnect directly into scenario selection', () => {
  for (const mode of [
    'campaign-scenario',
    'campaign-intro',
    'campaign-loading',
  ]) {
    const l = createMenuLaunch()
    l.observe({ mode: 'connecting', launchAction: 47 })
    assert(l.pending)
    l.observe({ mode })
    assert.equal(l.pending, null)
    l.tick()
    assert.equal(l.pending, null)
  }
})
