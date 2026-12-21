import assert from 'node:assert/strict'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const [workspace] = process.argv.slice(2)
const load = (name) =>
  import(pathToFileURL(join(workspace, 'tests/quality/visual', name)))
const { runQueue, classifyFailure } = await load('runner.mjs')
const { writeQueue } = await load('queue-store.mjs')
const requireQuality = createRequire(
  join(workspace, 'tests/quality/package.json'),
)
const pngPath = requireQuality.resolve('pngjs')

const directory = mkdtempSync(join(tmpdir(), 'goonk-visual-runner-contract-'))
const matrixRunner = join(directory, 'fixture.cjs')
const baselineDir = join(directory, 'baseline')
const comparison = join(directory, 'comparison.json')
const malformed = join(directory, 'malformed.json')

function rule(job) {
  return { status: 'pending', attempts: 0, history: [], ...job }
}

function capture(jobId, source, screens, images) {
  return rule({
    id: jobId,
    source,
    kind: 'capture',
    screens: [screens],
    format: 'phone',
    language: 'fr',
    engine: 'chromium',
    width: 320,
    images,
    suite: 'contract',
  })
}

function command(jobId, script, options = {}) {
  return rule({
    id: jobId,
    kind: 'command',
    command: [process.execPath, '-e', script],
    ...options,
  })
}

function setup() {
  writeFileSync(
    matrixRunner,
    `
    const {writeFileSync} = require('node:fs')
    const {join} = require('node:path')
    const {PNG} = require(${JSON.stringify(pngPath)})
    const output = process.env.UI_CAPTURE_DIR
    const type = process.env.UI_CASES
    if (type !== 'missing') {
      const screenshot = (brightness) => {
        const image = new PNG({width: 16, height: 16})
        image.data.fill(brightness)
        for (let offset = 3; offset < image.data.length; offset += 4) image.data[offset] = 255
        return PNG.sync.write(image)
      }
      const baseline = type === 'reference'
      writeFileSync(join(output,'same.png'), screenshot(30))
      writeFileSync(join(output,'changed.png'), screenshot(baseline ? 30 : 170))
      if (!baseline) writeFileSync(join(output,'unbound.png'), screenshot(30))
      if (process.env.UI_DEPENDENCY_DIR) writeFileSync(join(output,'deps-same.json'), '{}')
      writeFileSync(join(output,'metadata.json'), '{}')
    }
  `,
  )
  writeFileSync(
    comparison,
    JSON.stringify({
      results: [
        { file: 'same-command.png', changedPixels: 0 },
        { image: 'changed-command.png', changedPixels: 10 },
      ],
    }),
  )
  writeFileSync(malformed, 'invalid report')
}

async function verify(runDir) {
  const events = []
  const jobs = [
    capture('baseline', 'reference', 'reference', ['same.png', 'changed.png']),
    capture('variant', 'candidate', 'candidate', [
      'same.png',
      'changed.png',
      'unbound.png',
    ]),
    capture('missing', 'candidate', 'missing', ['absent.png']),
    command('record', 'process.stdout.write(process.env.FIXTURE_VALUE)', {
      attempts: undefined,
      env: { FIXTURE_VALUE: 'contract' },
      cwd: directory,
      timeoutMs: 0,
      comparison,
    }),
    command('interrupted', 'process.exitCode = 0', { status: 'running' }),
    command('bad-report', 'process.exitCode = 0', { comparison: malformed }),
    command('deadline', "require('node:fs').watch('.')", { timeoutMs: 500 }),
    command(
      'assertion',
      "console.error('AssertionError'); process.exitCode = 1",
    ),
    command(
      'no-program-log',
      "require('node:fs').unlinkSync(process.env.TEST_LOG);process.exitCode=1",
      { env: { TEST_LOG: join(runDir, 'logs', 'no-program-log.log') } },
    ),
  ]
  writeQueue(runDir, {
    context: {
      root: directory,
      referenceDir: directory,
      baselineDir,
      matrixRunner,
      jobTimeoutMs: 10_000,
    },
    jobs,
  })
  const { jobs: completed } = await runQueue(runDir, {
    maxAttempts: 2,
    onEvent: (entry) => events.push(entry),
  })
  const [
    baseline,
    variant,
    missing,
    record,
    interrupted,
    badReport,
    deadline,
    assertion,
    lostLog,
  ] = completed
  assert.equal(baseline.status, 'passed')
  assert.deepEqual(
    variant.results.map(({ status }) => status),
    ['identique', 'écart', 'sans-référence'],
  )
  assert.ok(existsSync(join(runDir, 'differences', 'contract', 'changed.png')))
  assert.ok(existsSync(join(baselineDir, 'contract', 'deps-same.json')))
  assert.ok(existsSync(join(runDir, 'logs', 'metadata.json')))
  assert.deepEqual(missing.history[0].missing, ['absent.png'])
  assert.equal(missing.history[0].classification, 'capture-manquante')
  assert.equal(record.results[1].image, 'changed-command.png')
  assert.match(
    readFileSync(join(runDir, 'logs', 'record.log'), 'utf8'),
    /contract/,
  )
  assert.equal(interrupted.history[0].status, 'interrupted')
  assert.ok(events.some((entry) => entry.includes('job(s) interrompu')))
  assert.equal(badReport.attempts, 2)
  assert.equal(deadline.history[0].classification, 'processus-tué')
  assert.equal(assertion.attempts, 1)
  assert.equal(lostLog.status, 'failed')
  assert.equal(lostLog.history[0].classification, 'inconnu')
}

try {
  assert.equal(classifyFailure('Cannot find module'), 'environnement')
  assert.equal(classifyFailure('Browser closed'), 'navigateur-planté')
  assert.equal(classifyFailure('Timeout 500ms exceeded'), 'délai-dépassé')
  setup()
  await verify(join(directory, 'run'))
  const empty = join(directory, 'empty')
  writeQueue(empty, {
    context: { root: directory, baselineDir, matrixRunner },
    jobs: [],
  })
  assert.deepEqual((await runQueue(empty)).jobs, [])
} finally {
  rmSync(directory, { recursive: true, force: true })
}
console.log(
  'Visual runner recovery, process bounds and screenshot verdicts verified.',
)
