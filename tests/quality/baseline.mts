import { execFileSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

interface Scope {
  readonly name: string
  readonly directories: readonly string[]
  readonly paths?: readonly string[]
}

const root = fileURLToPath(new URL('../..', import.meta.url))
const c8Cli = fileURLToPath(
  new URL('./node_modules/c8/bin/c8.js', import.meta.url),
)
const c8Config = fileURLToPath(new URL('./c8.config.json', import.meta.url))
const outputDirectory = join(root, 'tests/quality/coverage-baseline')
const sourceFile = /\.(?:m?js|jsx)$/
const testFile = /\.(?:test|spec)\.(?:m?js|jsx)$/
const engineBridgeDirectory = 'work/vcmi-wasm/lib/html5'
const gameScopes: readonly Scope[] = [
  { name: 'frontend', directories: ['src', 'web'] },
  { name: 'scripts', directories: ['scripts'] },
  {
    name: 'engine-bridge',
    directories: [engineBridgeDirectory],
    paths: ['dialogs.js', 'libopfs.js', 'opfs-worker.js'].map(
      (file) => `${engineBridgeDirectory}/${file}`,
    ),
  },
]
const relayScopes: readonly Scope[] = [{ name: 'relay', directories: ['.'] }]

function readGit(cwd: string, argumentsList: readonly string[]): string {
  return execFileSync('git', argumentsList, { cwd, encoding: 'utf8' })
}

function inventory(cwd: string, scope: Scope): string[] {
  const paths = scope.paths ?? scope.directories
  const files = readGit(cwd, ['ls-files', '-z', '--', ...paths])
    .split('\0')
    .filter((file) => sourceFile.test(file) && !testFile.test(file))
    .filter((file) => scope.name !== 'relay' || !file.includes('/'))
  if (!files.length) throw new Error(`Inventaire vide pour ${scope.name}.`)

  return files
}

function verifyReport(
  reportPath: string,
  cwd: string,
  files: readonly string[],
): void {
  const parsed: unknown = JSON.parse(readFileSync(reportPath, 'utf8'))
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Invalid coverage report')
  }

  if (!('total' in parsed)) {
    throw new Error('Missing coverage total')
  }

  const { total, ...report } = parsed
  if (typeof total !== 'object' || total === null) {
    throw new Error('Invalid coverage total')
  }

  if (!('lines' in total)) {
    throw new Error('Missing coverage lines')
  }

  if (typeof total.lines !== 'object' || total.lines === null) {
    throw new Error('Invalid coverage lines')
  }

  if (!('total' in total.lines)) {
    throw new Error('Missing coverage line total')
  }

  const missing = files.filter(
    (file) => !Object.hasOwn(report, resolve(cwd, file)),
  )
  if (
    missing.length ||
    Object.keys(report).length !== files.length ||
    !total.lines.total
  ) {
    throw new Error(
      `Le rapport ne correspond pas à l’inventaire. Fichiers absents : ${missing.join(', ')}`,
    )
  }
}

function writeReport(
  cwd: string,
  scope: Scope,
  files: readonly string[],
  rawDirectory: string,
): void {
  const reportDirectory = join(outputDirectory, scope.name)
  rmSync(reportDirectory, { recursive: true, force: true })
  mkdirSync(reportDirectory, { recursive: true })
  execFileSync(
    process.execPath,
    [
      c8Cli,
      'report',
      `--config=${c8Config}`,
      `--temp-directory=${rawDirectory}`,
      `--reports-dir=${reportDirectory}`,
      ...scope.directories.map((directory) => `--src=${directory}`),
      ...files.map((file) => `--include=${file}`),
    ],
    { cwd, stdio: 'inherit' },
  )
  verifyReport(join(reportDirectory, 'coverage-summary.json'), cwd, files)
  const revision = readGit(cwd, ['rev-parse', 'HEAD']).trim()
  const worktree = readGit(cwd, [
    'status',
    '--short',
    '--untracked-files=no',
  ]).trimEnd()
  const provenance = { revision, worktree, node: process.version, files }
  writeFileSync(
    join(reportDirectory, 'inventory.json'),
    `${JSON.stringify(provenance, null, 2)}\n`,
  )
}

function runBaseline(cwd: string, scopes: readonly Scope[]): void {
  const rawDirectory = mkdtempSync(join(tmpdir(), 'goonk-coverage-'))
  try {
    execFileSync('npm', ['test'], {
      cwd,
      env: { ...process.env, NODE_V8_COVERAGE: rawDirectory },
      stdio: 'inherit',
    })
    for (const scope of scopes) {
      console.log(`Couverture initiale — ${scope.name}`)
      writeReport(cwd, scope, inventory(cwd, scope), rawDirectory)
    }
  } finally {
    rmSync(rawDirectory, { recursive: true, force: true })
  }
}

const [target = 'game', relayPath = join(root, '../heroes-goonk-relay')] =
  process.argv.slice(2)
switch (target) {
  case 'game':
    runBaseline(root, gameScopes)
    break
  case 'relay':
    runBaseline(resolve(relayPath), relayScopes)
    break
  default:
    throw new Error('Choisir le périmètre « game » ou « relay ».')
}
