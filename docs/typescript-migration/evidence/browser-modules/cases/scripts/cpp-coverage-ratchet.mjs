import { createRandom } from '../../inputs.mjs'

const filenames = [
  '/ci/work/vcmi-wasm/lib/era/A.h',
  'C:\\ci\\work\\vcmi-wasm\\lib\\era\\A.h',
  '/ci/work/vcmi-wasm/lib/era/B.cpp',
  'work/vcmi-wasm/server/era/C.cpp',
  '/ci/work/vcmi-wasm/test/era/T.cpp',
  '/work/vcmi-wasm/x/work/vcmi-wasm/lib/era/B.cpp',
  'work/vcmi-wasm/',
  '/usr/include/vector',
  '',
]
const percents = [0, 21.89, 21.9, 59.99, 60, 79, 79.985, 79.99, 80, 95.555, 100]

const entry = (random) => ({
  filename: random.pick(filenames),
  summary: { lines: { percent: random.pick(percents) } },
})
const entries = (random) =>
  Array.from({ length: random.next(6) }, () => entry(random))

function report(random) {
  if (random.next(8)) return { data: [{ files: entries(random) }] }
  return random.pick([
    {},
    { data: null },
    { data: [] },
    { data: [null] },
    { data: [{}] },
    { data: [{ files: null }] },
    { data: [{ files: [{ filename: filenames[0] }] }] },
    { data: [{ files: [{}] }] },
    { data: [{ files: entries(random) }, { files: entries(random) }] },
    null,
  ])
}

const baseline = (random) =>
  Object.fromEntries(
    ['lib/era/A.h', 'lib/era/B.cpp', 'server/era/C.cpp', 'gone.h']
      .filter(() => random.next(2))
      .map((name) => [name, random.pick([...percents, null])]),
  )

function check(texts, paths) {
  return (module) => {
    const events = []
    const read = (...parts) => {
      events.push(['read', ...parts])
      return texts[parts[0]]
    }
    const log = {
      log: (...parts) => events.push(['log', ...parts]),
      error: (...parts) => events.push(['error', ...parts]),
    }
    let result
    try {
      result = module.runCoverageCheck(paths, read, log)
    } catch (error) {
      result = error.name
    }
    return [result, events]
  }
}

export default function* cppCoverageRatchetCases() {
  const random = createRandom(31)
  yield ['minimum', (module) => module.newFileMinimum]
  for (const name of filenames)
    yield [name, (module) => module.relativeSource(name)]
  yield ['no path', check({}, [])]
  yield ['broken baseline', check({ base: '{' }, ['base'])]
  yield ['empty baseline', check({ base: 'null', one: '{}' }, ['base', 'one'])]
  for (let index = 0; index < 8_000; index++) {
    const exports = Array.from({ length: random.next(4) }, () => report(random))
    const known = baseline(random)
    yield [
      JSON.stringify(exports),
      (module) => [...module.collectLineCoverage(exports)],
    ]
    const coverage = Array.from({ length: random.next(5) }, () => [
      random.pick(['lib/era/A.h', 'lib/era/B.cpp', 'new.h']),
      random.pick(percents),
    ])
    yield [
      JSON.stringify([coverage, known]),
      (module) => module.compareCoverage(new Map(coverage), known),
    ]
    const texts = { base: JSON.stringify(known) }
    for (const [order, value] of exports.entries())
      texts[`export-${order}`] = JSON.stringify(value)
    yield [JSON.stringify(texts), check(texts, Object.keys(texts))]
  }
}
