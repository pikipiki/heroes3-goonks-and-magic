import { createRandom } from '../inputs.mjs'
import { createClock } from '../virtual-clock.mjs'

const answers = [200, 201, 404, 409, 500, 502, 503, 504, 502, 503, 504]
const failures = [
  () => new TypeError('Failed to fetch'),
  () => new DOMException('Cancelled', 'AbortError'),
  () => new DOMException('Too slow', 'TimeoutError'),
  () => new SyntaxError('Unexpected'),
  () => Object.assign(new Error('late'), { name: 'TimeoutError' }),
]

async function request(module, seed) {
  const { next, pick } = createRandom(seed)
  const clock = createClock()
  const journal = []
  const transient = next(2)
  const fetch = (url, { signal, ...options }) => {
    const call = [clock.now, url, options, signal instanceof AbortSignal]
    journal.push(call)
    return new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => {
        journal.push([clock.now, 'limit'])
        reject(signal.reason)
      })
      const kind = next(transient ? 4 : 9)
      const answer = () => {
        if (kind === 1) return reject(pick(failures.slice(0, transient || 5))())
        const status = pick(transient ? [502, 503, 504] : answers)
        return resolve({ status, order: journal.length })
      }
      if (kind) clock.plan(pick([0, 3, 40, 900, 20000, 61000]), answer)
    })
  }
  const restore = clock.install({ fetch })
  const wait = next(4) ? () => journal.push([clock.now, 'waiting']) : undefined
  const options = pick([undefined, {}, { method: 'POST', body: 'same' }])
  try {
    const finished = module.requestHostedMatch('/matches', options, wait).then(
      (response) => journal.push([clock.now, response]),
      (error) => journal.push([clock.now, error.name, error.message]),
    )
    await clock.runUntil(400000)
    await finished
    return journal
  } finally {
    restore()
  }
}

async function reachDeadline(module, secondAnswer) {
  const clock = createClock()
  const journal = []
  const delays = [Infinity, secondAnswer]
  const fetch = (url, { signal }) => {
    journal.push([clock.now, 'fetch'])
    return new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason))
      const delay = delays.shift() ?? Infinity
      if (delay < Infinity) clock.plan(delay, () => resolve({ status: 503 }))
    })
  }
  const restore = clock.install({ fetch })
  try {
    module.requestHostedMatch('/matches').then(
      (response) => journal.push([clock.now, response]),
      (error) => journal.push([clock.now, error.name]),
    )
    await clock.runUntil(200000)
    return journal
  } finally {
    restore()
  }
}

export default function* hostedMatchRequestCases() {
  for (const answer of [32748, 32749, 32749.5, 32750, 32751])
    yield [`deadline ${answer}`, (module) => reachDeadline(module, answer)]
  for (let seed = 1; seed <= 4000; seed++)
    yield [`request ${seed}`, (module) => request(module, seed)]
}
