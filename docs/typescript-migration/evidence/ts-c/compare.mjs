import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { inspect, isDeepStrictEqual } from 'node:util'
import { drawCases } from './cases.mjs'

const root = resolve(import.meta.dirname, '../../../..')
const [reference = 'origin/main', candidate = root, rounds = '20000'] =
  process.argv.slice(2)
const names = [
  'battle-floor',
  'battle-guidance',
  'battle-inspection',
  'henchman-sheet',
  'war-machine-stats',
]
const workspace = mkdtempSync(join(tmpdir(), 'ts-c-'))
execFileSync('tar', ['-x', '-C', workspace], {
  input: execFileSync(
    'git',
    ['archive', reference, '--', ':(glob)web/**/*.mjs'],
    { cwd: root, maxBuffer: 1 << 28 },
  ),
})
for (const runtime of ['mui-runtime.mjs', 'radar-runtime.mjs'])
  cpSync(join(root, 'web/ui', runtime), join(workspace, 'web/ui', runtime))

const load = async (folder) =>
  Object.fromEntries(
    await Promise.all(
      names.map(async (name) => [
        name,
        await import(pathToFileURL(resolve(folder, `web/${name}.mjs`)).href),
      ]),
    ),
  )
const previous = await load(workspace)
const current = await load(candidate)
const localeSession = globalThis[Symbol.for('heroes-goonk.locale-session')]

const canvas = (log) =>
  new Proxy(
    {},
    {
      set: (_target, key, value) => log.push(['set', key, value]) > 0,
      get:
        (_target, key) =>
        (...args) =>
          log.push([key, ...args]),
    },
  )

function outcome(action, module) {
  const log = []
  try {
    return { value: action(module, log, canvas(log)), log }
  } catch (error) {
    return { error: error.name, log }
  }
}

const totals = {}
const differences = []
for (const name of names) {
  const [before, after] = [previous[name], current[name]].map((module) =>
    Object.entries(module).map(([key, value]) => [key, value.length]),
  )
  if (!isDeepStrictEqual(before, after))
    differences.push({ name, label: 'exports', before, after })
}
for (let round = 0; round < Number(rounds); round++) {
  const { language, cases } = drawCases()
  localeSession.language = language
  for (const [name, label, action] of cases) {
    const key = `${name} ${label}`
    totals[key] ??= { runs: 0, errors: 0, results: new Set() }
    const before = outcome(action, previous[name])
    const after = outcome(action, current[name])
    totals[key].runs++
    if (before.error) totals[key].errors++
    if (totals[key].results.size < 50)
      totals[key].results.add(inspect(before, { depth: 6 }))
    if (!isDeepStrictEqual(before, after))
      differences.push({ name, label, round, before, after })
  }
}
rmSync(workspace, { recursive: true, force: true })
for (const [key, { runs, errors, results }] of Object.entries(totals))
  console.log(
    `${key}: ${runs} runs, ${errors} errors, ${results.size >= 50 ? '50+' : results.size} distinct results`,
  )
for (const difference of differences.slice(0, 3))
  console.log(inspect(difference, { depth: 8 }))
console.log(`${differences.length} differences`)
if (differences.length) process.exitCode = 1
