import { createRandom } from '../../inputs.mjs'

const files = {
  'work/vcmi-wasm/test/era/Z.cc': '/* one\ntwo */ int a; // NOLINT\n',
  'work/vcmi-wasm/lib/era/A.h': '// keep\nint a; // keep\n',
  'work/vcmi-wasm/lib/era/B.h': 'int b;\n',
  'work/vcmi-wasm/server/era/C.cpp': '// Copyright\n// keep\n',
  'work/vcmi-wasm/lib/battle/Unit.h': '// upstream\n',
  'web/app.mjs': '// js\n',
}
const modes = [undefined, 'inventory', 'init', 'check', 'shrink', 'reset', '']

const counts = (random) =>
  Object.fromEntries(
    ['one', 'two', 'three']
      .filter(() => random.next(3))
      .map((hash) => [hash, random.next(4)]),
  )
const listing = (random) =>
  Object.fromEntries(
    ['a.h', 'b.h', 'c.h']
      .filter(() => random.next(3))
      .map((name) => [name, counts(random)]),
  )

function baselineText(random, report) {
  if (random.next(3)) return JSON.stringify(report)
  return random.pick([
    null,
    undefined,
    '',
    '{',
    '{}',
    '{"schema":2,"files":{}}',
    '{"schema":1}',
    JSON.stringify({ schema: 1, files: listing(random) }),
    JSON.stringify({ schema: '1', files: {} }),
  ])
}

const previousText = (random, report) =>
  random.pick([
    null,
    undefined,
    '{',
    JSON.stringify(report),
    JSON.stringify({ schema: 1, files: listing(random) }),
  ])

function run(options) {
  return (module) => {
    const events = []
    let result
    try {
      result = module.runCppCommentRatchet({
        ...options,
        writeBaseline: (value) =>
          events.push(['write', value === options.report]),
        log: (...parts) => {
          events.push(['log', ...parts])
          return 'logged'
        },
      })
    } catch (error) {
      const expected = /baseline|forbidden|inventory/.test(error.message)
      result = [error.name, expected ? error.message : '']
    }
    return [result, events]
  }
}

function* inventoryCases(random) {
  for (let index = 0; index < 500; index++) {
    const names = Array.from({ length: random.next(8) }, () =>
      random.pick(Object.keys(files)),
    )
    yield [
      JSON.stringify(names),
      (module) => {
        const reads = []
        const report = module.inventoryCppComments(names, (name) => {
          reads.push(name)
          return files[name]
        })
        return [JSON.stringify(report), reads]
      },
    ]
  }
}

export default function* cppCommentRatchetCases() {
  const random = createRandom(32)
  yield ['path', (module) => module.cppCommentBaselinePath]
  yield* inventoryCases(random)
  for (let index = 0; index < 10_000; index++) {
    const report = {
      schema: 1,
      metrics: { comments: random.next(9) },
      files: listing(random),
    }
    const allowed = listing(random)
    yield [
      JSON.stringify([report.files, allowed]),
      (module) => module.commentGrowth(report.files, allowed),
    ]
    const options = {
      report,
      baselineText: baselineText(random, report),
      ...(random.next(3) ? { mode: random.pick(modes) } : {}),
      ...(random.next(2) ? { previousText: previousText(random, report) } : {}),
    }
    yield [JSON.stringify(options), run(options)]
  }
}
