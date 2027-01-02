import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { frame, greeting, readAnswers } from './native-match-messages.mts'

import type {
  MatchPair,
  MatchSeat,
  SeatEngine,
} from './native-match-seat.types.mts'

const versionPosition = 4
const answerLimit = 30_000

const within = <Result,>(
  promise: Promise<Result>,
  label: string,
): Promise<Result> => {
  const signal = AbortSignal.timeout(answerLimit)
  return Promise.race([
    promise,
    once(signal, 'abort').then(() => {
      throw new Error(`${label} never came`)
    }),
  ])
}

export function sitDown(engine: SeatEngine, seat: number): MatchSeat {
  const version = readFileSync(engine.checkpoint).readInt32LE(versionPosition)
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
      return (await this.follow(content, player)).accepted
    },
    async follow(content, player = seat) {
      number += 1
      stream.write(frame(content({ player, number })))
      const { value } = await within(answers.next(), 'The answer')
      assert.equal(value?.number, number, 'The connection answers in order')
      return value
    },
  }
}

export async function twoPlayerMatch(engine: SeatEngine): Promise<MatchPair> {
  const scenario = (await engine.scenarios(2)).find(({ seats }) =>
    seats.every(({ human }) => human),
  )
  if (scenario === undefined) {
    throw new Error('Missing scenario for two players')
  }
  const seats = scenario.seats.map(({ color }) => color)
  assert.deepEqual(seats, [0, 1])
  return { scenario: scenario.id, seats, factions: seats.map(() => null) }
}
