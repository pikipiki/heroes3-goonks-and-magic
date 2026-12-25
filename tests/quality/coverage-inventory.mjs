import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { coveredModules } from './covered-modules.mjs'

const projectRoot = fileURLToPath(new URL('../..', import.meta.url))
const qualityDirectory = fileURLToPath(new URL('.', import.meta.url))
const inventoryPath = join(
  projectRoot,
  'docs/typescript-migration/inventory-baseline.csv',
)
const metrics = ['lines', 'statements', 'functions', 'branches']
const covered = new Set(coveredModules)

function readActiveFiles() {
  const [header, ...entries] = readFileSync(inventoryPath, 'utf8')
    .trimEnd()
    .split(/\r?\n/u)
  if (header !== 'path,extension,area,sha256,bytes,disposition') {
    throw new Error('Unrecognized G0 inventory columns')
  }
  return entries
    .filter((entry) => entry.endsWith(',active_source'))
    .map((entry) => {
      const [file, extension, area, digest, bytes, disposition] =
        entry.split(',')
      if (
        !/^[\w./-]+$/u.test(file) ||
        !extension ||
        !area ||
        !digest ||
        !bytes ||
        disposition !== 'active_source'
      ) {
        throw new Error(`Invalid active source entry in ${inventoryPath}`)
      }
      return file
    })
}

function measuredPath(file) {
  const generated = `generated/${file}`
  const moved = file.startsWith('web/') && covered.has(generated)

  return moved ? generated : file
}

function reportScope(files, coverage) {
  const measurements = files.map((file) => {
    const measured = measuredPath(file)
    const stats = coverage[resolve(projectRoot, measured)]
    if (!stats) throw new Error(`No coverage measurement for ${file}`)
    return { file, stats }
  })
  const totals = Object.fromEntries(
    metrics.map((metric) => [
      metric,
      {
        total: measurements.reduce(
          (total, { stats }) => total + stats[metric].total,
          0,
        ),
        covered: measurements.reduce(
          (total, { stats }) => total + stats[metric].covered,
          0,
        ),
      },
    ]),
  )
  const incomplete = measurements.filter(({ stats }) =>
    metrics.some((metric) => stats[metric].total !== stats[metric].covered),
  )
  return { fileCount: files.length, totals, incomplete }
}

const activeFiles = readActiveFiles()
const activeMeasurements = activeFiles.map(measuredPath)
const files = [...new Set([...activeMeasurements, ...coveredModules])]
const directory = mkdtempSync(join(tmpdir(), 'goonk-coverage-inventory.'))
const reportPath = join(directory, 'coverage-summary.json')
const options = { cwd: projectRoot, stdio: 'inherit' }
execFileSync(
  process.execPath,
  [
    join(qualityDirectory, 'node_modules/vitest/vitest.mjs'),
    'run',
    '--config',
    join(qualityDirectory, 'vitest.config.mjs'),
    '--maxWorkers=2',
    '--coverage.enabled',
    `--coverage.reportsDirectory=${directory}`,
    ...metrics.map((metric) => `--coverage.thresholds.${metric}=0`),
    ...files.map((file) => `--coverage.include=${file}`),
  ],
  options,
)
execFileSync(
  process.execPath,
  [join(qualityDirectory, 'verify-coverage.mjs'), reportPath],
  options,
)

const coverage = JSON.parse(readFileSync(reportPath, 'utf8'))
const scopes = Object.fromEntries(
  ['web', 'src', 'scripts', 'work/browser-tests'].map((prefix) => [
    prefix,
    reportScope(
      activeFiles.filter((file) => file.startsWith(`${prefix}/`)),
      coverage,
    ),
  ]),
)
const revision = execFileSync('git', ['rev-parse', 'HEAD'], {
  cwd: projectRoot,
  encoding: 'utf8',
}).trim()
const worktree = execFileSync('git', ['status', '--short'], {
  cwd: projectRoot,
  encoding: 'utf8',
}).trimEnd()
const inventoryReport = join(directory, 'active-scope.json')
writeFileSync(
  inventoryReport,
  `${JSON.stringify({ revision, worktree, node: process.version, scopes }, null, 2)}\n`,
)
console.log(
  `${coveredModules.length} modules validated at 100%. G0 inventory report: ${inventoryReport}`,
)
