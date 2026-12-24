import { combinations, oddValues } from '../inputs.mjs'

const statuses = [200, 206, 304, 400, 404, 408, 425, 429, 499, 500, 501, 502]
const answers = [...statuses, 503, 504, 'offline', 'no-body', ...oddValues]

function createServer(script, journal) {
  const respond = (answer, position) => {
    if (answer === 'offline') throw new TypeError(`Offline ${position}`)
    if (answer === 'no-body') return { status: 503, body: null, position }
    const cancel = async () => {
      journal.push(['cancel', position])
      if (position && answer === 500) throw new Error('Body already locked')
    }
    return { status: answer, body: { cancel }, position }
  }
  let position = 0
  return async (...request) => {
    journal.push(['fetch', ...request])
    return respond(script[position], position++)
  }
}

async function withPlainClock(journal, action) {
  const { setTimeout: nativeTimer, fetch: nativeFetch } = globalThis
  const nativeTimeout = AbortSignal.timeout
  const wait = (duration, resume) => {
    journal.push(['wait', duration])
    queueMicrotask(() => {
      journal.push(['resume', duration])
      resume()
    })
  }
  globalThis.setTimeout = (resume, duration) => wait(duration, resume)
  AbortSignal.timeout = (duration) => {
    const controller = new AbortController()
    wait(duration, () => controller.abort())
    return controller.signal
  }
  try {
    return await action()
  } finally {
    globalThis.setTimeout = nativeTimer
    globalThis.fetch = nativeFetch
    AbortSignal.timeout = nativeTimeout
  }
}

async function record(journal, action) {
  try {
    const { status, position } = await action()
    return { status, position, journal }
  } catch (error) {
    return { error: `${error.name}: ${error.message}`, journal }
  }
}

const options = [undefined, {}, { headers: { Range: 'bytes=0-9' } }]

export default function* downloadFetchCases() {
  let turn = 0
  for (const script of combinations({ 0: answers, 1: answers, 2: answers })) {
    const request = options[turn++ % options.length]
    const label = JSON.stringify(Object.values(script).map(String))
    yield [
      `${label} own pause`,
      (module) => {
        const journal = []
        const fetcher = createServer(script, journal)
        const pause = async (duration) => journal.push(['pause', duration])
        return record(journal, () =>
          module.downloadFetch('/asset', request, { fetcher, pause }),
        )
      },
    ]
    yield [
      `${label} default pause`,
      (module) => {
        const journal = []
        return withPlainClock(journal, () => {
          globalThis.fetch = createServer(script, journal)
          return record(journal, () => module.downloadFetch('/asset', request))
        })
      },
    ]
  }
}
