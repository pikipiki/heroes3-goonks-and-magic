import assert from 'node:assert/strict'
import {
  button,
  createMatch,
  joinMatch,
  openHostedMatches,
  reachMatch,
  seatOf,
  tablet,
  useLocalHost,
} from './hosted-match-steps.mjs'
import { openLocalMatchHost } from './local-match-host.mjs'
import { openLocalSite } from './local-site.mjs'
import { action } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const kinds = (process.env.TEST_BROWSER ?? 'chromium,webkit').split(',')
const outages = (process.env.GOONK_OUTAGES ?? '1000').split(',').map(Number)
const quietTime = 20_000
const hostSeat = 0
const guestSeat = 1
const talkingRelay = { title: 'Match open elsewhere', answer: 'Resume here' }
const silentRelay = { title: 'Connection lost', answer: 'Resume match' }
const recoveryText = 'The connection was cut.'

async function timed(label, kind, work) {
  const startedAt = performance.now()
  const result = await work()
  const duration = Math.round(performance.now() - startedAt)
  console.log(JSON.stringify({ kind, label, duration }))
  return result
}

async function recovers(game, host, label, interrupt) {
  const before = seatOf(game.state())
  const joined = host.joins.length
  const state = await timed(label, game.kind, async () => {
    await interrupt()
    await host.untilJoins(joined + 1)
    return reachMatch(game, label)
  })
  assert.deepEqual(seatOf(state), before, `${label}: the seat comes back`)
  return state
}

async function survivesOutages(game, seat, host) {
  await recovers(game, host, 'cut', () => host.cut(seat))
  await game.page.getByText(recoveryText).waitFor({ state: 'detached' })
  for (const outage of outages)
    await recovers(game, host, `outage ${outage}`, () => {
      host.cut(seat)
      return host.refuseFor(outage)
    })
}

async function losesUnsentOrder(game, guest, host) {
  const { page } = game
  await recovers(game, host, 'silent link with an order', async () => {
    host.mute(hostSeat)
    await action(page, 'End turn').tap()
  })
  await page.getByText('Your last action may not have been recorded').waitFor()
  await button(page, 'Close').tap()
  assert(game.state().turn, 'The unsent order left the turn unchanged')
  assert(!guest.state().turn, 'The other player still waits')
  await action(page, 'End turn').tap()
  await guest.reach('The turn of the guest', ({ turn }) => turn)
  assert.equal(guest.state().day, 1, 'The turn passes once')
}

async function openSecondDevice(game, options) {
  const { origins } = await game.page.context().storageState()
  return openNativeGame(game.kind, {
    ...options,
    async prepare(page) {
      await options.prepare(page)
      await page.addInitScript((entries) => {
        for (const { name, value } of entries) localStorage.setItem(name, value)
      }, origins[0].localStorage)
    },
  })
}

async function movesToAnotherDevice(game, device, host, explains) {
  const question = explains ? talkingRelay : silentRelay
  const joined = host.joins.length
  await openHostedMatches(device)
  await button(device.page, 'My games (1)').tap()
  await device.page.getByRole('button', { name: /players connected/u }).tap()
  await button(device.page, 'Resume match').tap()
  await reachMatch(device, 'The second device')
  await game.page.getByText(question.title).waitFor()
  await assert.rejects(
    host.untilJoins(joined + 2, quietTime),
    { name: 'AbortError' },
    'The first device leaves the seat alone',
  )
  await button(game.page, question.answer).tap()
  await reachMatch(game, 'The seat taken back')
  await device.page.getByText(question.title).waitFor()
}

async function withMatch(kind, explains, play) {
  const engine = openNativeMatchServer(process.env.GOONK_MATCH_SERVER)
  const host = openLocalMatchHost(engine, { explains })
  const site = await openLocalSite({ origin, service: host.service })
  const options = {
    viewport: tablet,
    changes: {},
    site: site.origin,
    prepare: useLocalHost(host),
  }
  const games = []
  try {
    for (const each of [kind, kind])
      games.push(await openNativeGame(each, options))
    const [creator, guest] = games
    await createMatch(creator, host)
    await joinMatch(guest, host)
    await play({ creator, guest, host })
    const device = await openSecondDevice(guest, options)
    games.push(device)
    await movesToAnotherDevice(guest, device, host, explains)
    assert.deepEqual(host.failures, [], 'No refused request')
    for (const game of games) game.finish()
  } finally {
    for (const game of games) await game.close()
    site.close()
    await host.close()
    engine.remove()
  }
}

async function returnsAlone({ creator, guest, host }) {
  await survivesOutages(creator, hostSeat, host)
  await recovers(guest, host, 'cut while waiting', () => host.cut(guestSeat))
  await losesUnsentOrder(creator, guest, host)
}

async function asksFirst({ guest, host }) {
  const joined = host.joins.length
  host.cut(guestSeat)
  await guest.page.getByText(silentRelay.title).waitFor()
  assert.equal(host.joins.length, joined, 'No return without a gesture')
  await button(guest.page, silentRelay.answer).tap()
  await reachMatch(guest, 'The return after the question')
}

for (const kind of kinds) {
  await withMatch(kind, true, returnsAlone)
  console.log(`PASS ${kind} returns to the match without a gesture`)
  await withMatch(kind, false, asksFirst)
  console.log(`PASS ${kind} asks first when the relay gives no reason`)
}
