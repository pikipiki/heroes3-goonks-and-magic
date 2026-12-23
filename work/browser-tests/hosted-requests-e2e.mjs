import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, readFileSync } from 'node:fs'
import {
  frame,
  greeting,
  prepareMatch,
  readAnswers,
  requests,
  restartMatch,
} from './native-match-messages.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'

const versionPosition = 4
const refusedDepth = 1000
const acceptedDepth = 100
const answerLimit = 30_000
const [first, second] = [0, 1]

const within = (promise, label) => {
  const signal = AbortSignal.timeout(answerLimit)
  return Promise.race([
    promise,
    once(signal, 'abort').then(() => {
      throw new Error(`${label} never came`)
    }),
  ])
}

function sitDown(engine, version, seat) {
  const stream = engine.join(seat)
  const answers = readAnswers(stream)
  const left = once(stream, 'close')
  let number = 0
  stream.write(frame(greeting(version)))
  return {
    left: () => within(left, 'The end of the connection'),
    leave: () => stream.destroy(),
    send: (content) => stream.write(frame(content)),
    async ask(content, player = seat) {
      number += 1
      stream.write(frame(content({ player, number })))
      const { value } = await within(answers.next(), 'The answer')
      assert.equal(value?.number, number, 'The connection answers in order')
      return value.accepted
    },
  }
}

async function chooseMatch(engine) {
  const scenario = (await engine.scenarios(2)).find(({ seats }) =>
    seats.every(({ human }) => human),
  )
  const seats = scenario.seats.map(({ color }) => color)
  assert.deepEqual(seats, [first, second])
  return { scenario: scenario.id, seats, factions: seats.map(() => null) }
}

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
  const match = await chooseMatch(engine)
  await engine.start(match)
  const version = readFileSync(engine.checkpoint).readInt32LE(versionPosition)
  const join = (seat) => sitDown(engine, version, seat)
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
