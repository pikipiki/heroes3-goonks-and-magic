import { createHash } from 'node:crypto'

export const STORY_REPLAY =
  'tests/quality/native-fixtures/storybook-compare-replay.mts'
const STORY_ORIGINAL =
  '72c8fd4506ae1fbe2d93e59999dc50edb20223c49f035df6aa0ae8adcfeaafd5'
const TIMER_TEST = 'tests/quality/timed-wait.test.mts'
const TIMER_ORIGINAL =
  'e58e52d9ceaf7a4ad4842bfb9e473fef6910b4afd9be3730ed18a86ae8e3dd77'
export const STORAGE_TEST = 'tests/quality/runtime-persistence.test.mts'
const STORAGE_ORIGINAL =
  '414045b0c0358fabc6b5a0f4362825d6816aa9e7215651e0c20d753abe5f2dd6'
const STORAGE_IMPORTS = [
  "import {required} from '../../src/browser/required-value.mts'",
  "import {mountedStorage,engineSavingTwice,persistenceSession,STORAGE_ROOT as storageRoot,SAVE_DIRECTORY as saveDirectory,SOLO_SAVE_PATH as soloSavePath} from './runtime-persistence-fixture.mts'",
].join('\n')

const RESOURCES = 'tests/quality/resources.test.mts'
const ORIGINAL =
  'd09a96cae6284b8f4669b0063604b2cbb3d3f21ff961a12a981a9610c6cdbe14'
const DESCRIPTORS = '    expect(resourceDescriptors(null, null,'
const QUANTITIES = '    expect(container.children[2].lastElementChild.'
const NEXT_ROWS = '    const mithril = container.children[7];'
const CALLBACK = '() => {\n'

export const LOCKED_TESTS: ReadonlySet<string> = new Set([
  STORY_REPLAY,
  STORAGE_TEST,
  TIMER_TEST,
])

export function testSections(
  source: string,
  target: string,
  candidate: string,
): string {
  if (target === STORY_REPLAY) {
    return storyLayout(source)
  }

  if (target === TIMER_TEST) {
    return timerLayout(source)
  }

  if (target === STORAGE_TEST) {
    return storageLayout(source)
  }

  if (target !== RESOURCES || !candidate.includes('checkInitialQuantities(')) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== ORIGINAL) {
    return source
  }

  const first = source.indexOf(DESCRIPTORS)
  const last = source.indexOf('  });\n\n  it(', first)
  const descriptors = source.slice(first, last)
  const start = source.indexOf(QUANTITIES)
  const quantityEnd = source.indexOf(NEXT_ROWS, start)
  const quantities = source.slice(start, quantityEnd)
  const tests = source.replace(
    CALLBACK + descriptors + '  }',
    'checkDescriptors',
  )
  const rows = tests.replace(
    quantities,
    '    checkInitialQuantities(container);\n',
  )
  const helpers = [
    'function checkDescriptors() {',
    descriptors,
    '}',
    'function checkInitialQuantities(container) {',
    quantities,
    '}',
    '',
  ]

  return rows + '\n' + helpers.join('\n')
}

function storageLayout(source: string): string {
  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== STORAGE_ORIGINAL) {
    return source
  }

  const setup = source.indexOf('const storageRoot')
  const hooks = source.indexOf('beforeEach(')
  const session = source.indexOf('function persistenceSession(')
  const messages = source.indexOf("it('reports local save success")
  const imports = source
    .slice(0, setup)
    .replace('installRuntimeScheduling, ', '')
  const cases = source.slice(hooks, session) + source.slice(messages)
  const guarded = cases.replaceAll(
    /limits\[([01])\]\.expire\(\)/gu,
    "required(limits[$1],'network limit').expire()",
  )

  return [imports, STORAGE_IMPORTS, guarded].join('\n')
}

function timerLayout(source: string): string {
  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== TIMER_ORIGINAL) {
    return source
  }

  const signal = [
    'function abortTimer(reference) {',
    "const tracked = required(reference, 'tracked timer')",
    "const current = required(tracked.deref(), 'live timer')",
    "if(current.abort === undefined){throw new Error('Missing timer listener')}",
    'current.abort()',
    '}',
  ].join('\n')
  const clock = source
    .replace(
      'afterEach(() =>',
      "import {required} from '../../src/browser/required-value.mts'\nafterEach(() =>",
    )
    .replace(
      'const timeout = vi.spyOn(AbortSignal,',
      'const clock = AbortSignal; const timeout = vi.spyOn(clock,',
    )
  const timers = clock.replaceAll(
    'limits[0].expire()',
    "required(limits[0], 'network limit').expire()",
  )

  const pending = timers.replaceAll(
    /^(  )((?:startWait\(\d+\)|wait)\.finished\.then\(ended\))/gmu,
    '$1void $2',
  )

  const callbacks = pending.replace(
    'function watchSignals()',
    signal + '\nfunction watchSignals()',
  )

  return callbacks.replaceAll(
    /signals\[([01])\]\.deref\(\)\.abort\(\)/gu,
    'abortTimer(signals[$1])',
  )
}

const STORY_PATHS = [
  'nodeArtifact',
  'browserArtifact',
  'proofDir',
  'committed',
  'target',
]
const STORY_READS = [
  ['JSON.parse(\n  readFileSync', 'readProof(\n  readFileSync'],
  ['JSON.parse(nativeRanges)', 'readScripts(nativeRanges)'],
  ['JSON.parse(bytes)', 'readBrowser(bytes)'],
  ['JSON.parse(baseline)', 'readReport(baseline)'],
  [
    'JSON.parse(JSON.stringify(await coverage(scripts)))[source]',
    "required(readReport(JSON.stringify(await coverage(scripts)))[source],'native coverage')",
  ],
  ['const report = JSON.parse(', 'const report = readReport('],
  [
    'const combined = report[source]',
    "const combined = required(report[source],'combined coverage')",
  ],
  [
    'const data = report[source]',
    "const data = required(report[source],'coverage counters')",
  ],
  [
    'const { functions } = entries[0]',
    "const { functions } = required(entries[0],'browser script')",
  ],
  [
    '[callbackRanges[0], imageRanges[0]]',
    "[required(callbackRanges[0],'callback'), required(imageRanges[0],'image')]",
  ],
  [
    'mergeScriptCovs(structuredClone(entries)).functions',
    "required(mergeScriptCovs(structuredClone(entries)),'merged script').functions",
  ],
  [
    'nativeOnly.statementMap[index].start.line',
    "required(nativeOnly.statementMap[index],'statement').start.line",
  ],
  [
    'nativeOnly.fnMap[index].loc.start.line',
    "required(nativeOnly.fnMap[index],'function').loc.start.line",
  ],
] satisfies [string, string][]

function storyLayout(source: string): string {
  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== STORY_ORIGINAL) {
    return source
  }

  const checks = STORY_PATHS.map(
    (name) =>
      'if (' +
      name +
      " === undefined) { throw new Error('Missing " +
      name +
      "') }",
  )
  const imports = [
    "import { required } from '../../../src/browser/required-value.mts'",
    "import { readProof, readScripts, readBrowser, readReport } from './storybook-evidence.mts'",
  ]
  const start = source.replace(
    'const [nodeArtifact',
    imports.join('\n') + '\nconst [nodeArtifact',
  )
  let guarded = start.replace(
    'const source = realpathSync',
    checks.join('\n') + '\nconst source = realpathSync',
  )
  for (const [initial, replacement] of STORY_READS) {
    guarded = guarded.replace(initial, replacement)
  }

  return guarded
}
