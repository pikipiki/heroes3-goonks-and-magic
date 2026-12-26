import { localeSession } from '../../../../generated/web/locale-state.mjs'

export const oddValues = [
  undefined,
  null,
  '',
  0,
  -0,
  -1,
  1,
  2,
  1.5,
  NaN,
  Infinity,
  -Infinity,
  '72',
  'constructor',
  '__proto__',
  true,
  false,
]

export function createRandom(seed) {
  let state = Math.imul(seed, 2654435761) >>> 0
  const next = (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * limit)
  }
  const pick = (values) => values[next(values.length)]
  const text = (alphabet, limit) =>
    Array.from({ length: next(limit + 1) }, () => pick(alphabet)).join('')
  return { next, pick, text }
}

export function* combinations(fields) {
  const [[name, values], ...others] = Object.entries(fields)
  const tails = others.length
    ? [...combinations(Object.fromEntries(others))]
    : [{}]
  for (const value of values)
    for (const tail of tails) yield { [name]: value, ...tail }
}

export function sample(fields, random) {
  const record = {}
  for (const [name, values] of Object.entries(fields))
    if (random.next(5)) record[name] = random.pick(values)
  return record
}

export class StubImage {
  static requested = []
  static decoded = 0
  set src(value) {
    StubImage.requested.push(value)
    queueMicrotask(() =>
      StubImage.requested.length % 3
        ? this.onload?.()
        : this.onerror?.('failed'),
    )
  }
  decode() {
    return StubImage.decoded++ % 2
      ? Promise.reject(new Error('decode'))
      : Promise.resolve('decoded')
  }
}

export const warmingCase = (name) => [
  name,
  async (module) => {
    StubImage.requested = []
    StubImage.decoded = 0
    globalThis.Image = StubImage
    const first = module[name]()
    const results = await first
    return [first === module[name](), results, StubImage.requested]
  },
]

export const inEachLanguage = (action) => (module) =>
  ['fr', 'en'].map((language) => {
    localeSession.language = language
    return action(module)
  })

export function playSteps(steps, actions) {
  const log = []
  for (const step of steps) {
    try {
      log.push([step.name, actions[step.name](step, log)])
    } catch (error) {
      log.push([step.name, error.name])
    }
  }
  return log
}
