import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

const [workspace, cache, raw] = process.argv.slice(2)
const runs = join(cache, 'runs')
const modulePath = join(workspace, 'tests/quality/visual-queue.mjs')
const invoke = (args, status = 0) => {
  const result = spawnSync(process.execPath, [modulePath, ...args], {
    cwd: workspace,
    encoding: 'utf8',
    env: { ...process.env, GOONK_VISUAL_CACHE: cache, NODE_V8_COVERAGE: raw },
  })
  assert.ifError(result.error)
  assert.equal(result.status, status, result.stderr + result.stdout)
  return result
}
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
assert.match(
  invoke([]).stdout,
  /Usage : node tests\/quality\/visual-queue\.mjs/,
)
assert.match(invoke(['help', '--bogus'], 1).stderr, /Option inconnue : --bogus/)
assert.match(invoke(['resume'], 1).stderr, /Aucune exécution enregistrée/)
mkdirSync(runs, { recursive: true })
assert.match(invoke(['report'], 1).stderr, /Aucune exécution enregistrée/)
const filters = [
  '--base',
  'HEAD',
  '--suite',
  'gameplay',
  '--screen',
  'home',
  '--engine',
  'chromium',
  '--lang',
  'fr',
  '--width',
  '320',
  '--dry-run',
]
assert.match(invoke(['plan', ...filters]).stdout, /Référence.*HEAD/)
assert.match(invoke(['diagnose', ...filters]).stdout, /1 captures courantes/)
assert.equal(readdirSync(runs).length, 0)
assert.match(
  invoke(['short', '--base', 'HEAD', '--suite', 'fixture-no-such-suite'])
    .stdout,
  /Validation visuelle — réussi/,
)
const [runId] = readdirSync(runs)
const runDir = join(runs, runId)
const queueFile = join(runDir, 'queue.json')
const queue = read(queueFile)
assert.equal(queue.jobs.length, 0)
assert.equal(read(join(runDir, 'summary.json')).totals.jobs, 0)
const job = {
  id: 'fixture-command',
  kind: 'command',
  source: 'reference',
  suite: 'gameplay',
  engine: 'chromium',
  language: 'fr',
  width: 320,
  screens: ['home'],
  images: [],
  command: [process.execPath, '-e', 'console.log("fixture-command")'],
  status: 'pending',
  attempts: 0,
  history: [],
}
const cachedReference = join(cache, 'reference', queue.context.base.sha)
mkdirSync(cachedReference, { recursive: true })
assert.ok(existsSync(join(cachedReference, '.ready')))
mkdirSync(queue.context.baselineDir, { recursive: true })
queue.jobs = [job]
writeFileSync(queueFile, JSON.stringify(queue))
assert.match(
  invoke(['resume', '--attempts', '1']).stdout,
  /Carte de dépendances mise à jour/,
)
assert.equal(read(queueFile).jobs[0].status, 'passed')
assert.equal(read(queueFile).context.referenceDir, cachedReference)
assert.match(
  readFileSync(join(runDir, 'logs/fixture-command.log'), 'utf8'),
  /fixture-command/,
)
assert.match(
  invoke(['show', 'fixture-command', '--run', runId]).stdout,
  /fixture-command · passed/,
)
assert.match(
  invoke(['show', 'inconnu', '--run', runDir]).stdout,
  /Aucun job correspondant/,
)
assert.match(
  invoke(['explain', 'home', '--run', runDir]).stdout,
  /gameplay\/home/,
)
assert.match(
  invoke(['retry', '--failed', '--run', runDir]).stdout,
  /0 job\(s\) remis/,
)
assert.match(
  invoke([
    'retry',
    '--run',
    runDir,
    '--suite',
    'gameplay',
    '--engine',
    'chromium',
    '--lang',
    'fr',
    '--width',
    '320',
    '--screen',
    'home',
  ]).stdout,
  /1 job\(s\) remis/,
)
assert.match(
  invoke(['retry', '--run', runDir, '--suite', 'other']).stdout,
  /0 job\(s\) remis/,
)
assert.match(invoke(['report', '--run', runId]).stdout, /Rapport :/)
assert.match(invoke(['duplicates', '--base', 'HEAD']).stdout, /duplicates.md/)
assert.ok(existsSync(join(cache, 'duplicates.json')))
console.log('Planning, résumé, reprise et filtre de relance vérifiés.')

const neutral = join(workspace, 'web/goonk-visual-contract-neutral.mjs')
writeFileSync(neutral, 'export {}\n', { flag: 'wx' })
try {
  assert.match(
    invoke(['plan', ...filters]).stdout,
    /Fichiers sans effet sur les captures : 1/,
  )
} finally {
  rmSync(neutral)
}
const failed = read(queueFile)
failed.jobs[0].status = 'failed'
writeFileSync(queueFile, JSON.stringify(failed))
assert.match(
  invoke(['report', '--run', runId], 1).stdout,
  /Validation visuelle — échec/,
)
const visual = invoke([
  'diagnose',
  ...filters.filter((arg) => arg !== '--dry-run'),
  '--attempts',
  '1',
]).stdout
assert.match(visual, /Validation visuelle — réussi/)
const captureId = readdirSync(runs).find((candidateId) => candidateId !== runId)
const capture = read(join(runs, captureId, 'summary.json'))
assert.equal(capture.verdict, 'réussi')
assert.equal(capture.totals.images, 1)
assert.equal(capture.totals.passed, 2)
assert.deepEqual(capture.differences, [])
assert.deepEqual(capture.unreferenced, [])
console.log('Cas négatif, impact neutre et paire Chromium vérifiés.')
