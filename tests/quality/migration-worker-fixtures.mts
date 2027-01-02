import { createHash } from 'node:crypto'

export const TURN_PUSH_TEST = 'tests/turn-push.test.mts'
const TURN_DIGEST =
  'fed2f9b7a9d8a99b770bd9e84ba149520fca0fd7b9dbdc1f300d8a923185b026'
const SETUP_START = 11
const SETUP_COUNT = 15
const START_WORKER = 'startTurnWorker(scope, listeners, notifications, opened)'
const GUARD = "import {required} from '../src/browser/required-value.mts';"

export function turnPushLayout(source: string): string {
  if (createHash('sha256').update(source).digest('hex') !== TURN_DIGEST) {
    return source
  }

  const lines = source.split('\n')
  const setup = lines.splice(SETUP_START, SETUP_COUNT, START_WORKER + ';')
  const body = [
    GUARD,
    ...lines,
    'function ' + START_WORKER + '{',
    ...setup,
    '}',
  ].join('\n')
  const match = "const turn=required(notifications[1],'match notification');"
  const encounter =
    "const attack=required(notifications[2],'encounter notification');"

  return body
    .replace(
      'listeners.get(type)(',
      "required(listeners.get(type),'listener')(",
    )
    .replace(
      'assert.equal(notifications[1].data.match',
      match + "assert.equal(required(turn.data,'match data').match",
    )
    .replace('notifications[1].tag', 'turn.tag')
    .replace(
      'assert.equal(notifications[2].body',
      encounter + 'assert.equal(attack.body',
    )
    .replace(
      'notifications[2].data.match',
      "required(attack.data,'match data').match",
    )
}
