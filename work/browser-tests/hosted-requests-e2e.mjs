import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  prepareMatch,
  requests,
  restartMatch,
} from './native-match-messages.mjs'
import { sitDown, twoPlayerMatch } from './native-match-seat.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'

const refusedDepth = 1000
const acceptedDepth = 100
const [first, second] = [0, 1]

async function checkRequestedSave(host, checkpoint) {
  const saved = readFileSync(checkpoint)
  await host.ask(requests.save('Saves/Seat'))
  assert.ok(!existsSync(checkpoint.replace('Hosted-Turn', 'Seat')))
  assert.ok(readFileSync(checkpoint).equals(saved), 'The save is intact')
}

async function checkOwnRequests(host, guest) {
  assert.equal(await host.ask(requests.statistics()), true)
  assert.equal(await host.ask(requests.nestedState(acceptedDepth)), true)
  const forHost = [
    requests.statistics(),
    requests.sortBackpack(0),
    requests.pause(),
  ]
  for (const content of forHost)
    assert.equal(await guest.ask(content, first), false, 'Another seat')
  assert.equal(await host.ask(requests.splitStack(0)), false)
  assert.equal(await host.ask(requests.incompleteTrade()), false)
  assert.equal(await host.ask(requests.statistics()), true, 'No pause started')
  assert.equal(await guest.ask(requests.pause()), true, 'Its own pause')
}

async function checkUnreadableMessages(join, host) {
  const nested = requests.nestedState(refusedDepth)
  for (const content of [
    nested({ player: second, number: 1 }),
    prepareMatch(),
  ]) {
    const guest = join(second)
    guest.send(restartMatch())
    await guest.ask(requests.save('Saves/Seat'))
    guest.send(content)
    await guest.left()
    assert.equal(await host.ask(requests.statistics()), true, 'The other seat')
  }
}

const engine = openNativeMatchServer(process.env.GOONK_MATCH_SERVER)
try {
  const match = await twoPlayerMatch(engine)
  await engine.start(match)
  const join = (seat) => sitDown(engine, seat)
  const host = join(first)
  const guest = join(second)
  await checkRequestedSave(host, engine.checkpoint)
  await checkOwnRequests(host, guest)
  guest.leave()
  await checkUnreadableMessages(join, host)
  host.leave()
  await engine.stop()
  await engine.start(match)
  const returning = join(first)
  assert.equal(await returning.ask(requests.statistics()), true)
  returning.leave()
  console.log('PASS hosted requests stay with their seat')
} finally {
  await engine.stop()
  engine.remove()
}
