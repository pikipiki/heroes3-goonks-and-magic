import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { availableParallelism, tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { inspect } from 'node:util'

const root = resolve(import.meta.dirname, '../../../..')
const { transformSync } = createRequire(join(root, 'package.json'))('esbuild')
const playerFlag = '--in-workspace'
const [base, candidate, ...selection] = process.argv.slice(2)
if (!base || !candidate)
  throw new Error('Usage: compare.mjs <reference SHA> <candidate> [module…]')
const available = readdirSync(join(import.meta.dirname, 'cases'), {
  recursive: true,
})
  .filter((name) => /\.m[jt]s$/u.test(name))
  .map((name) => name.slice(0, -'.mjs'.length))
  .sort()
const names = selection.length ? selection : available
const extended = ['timed-wait']
const generated = ['ui/mui-runtime.mjs', 'ui/radar-runtime.mjs']
const playing = base === playerFlag
const workspace = playing
  ? candidate
  : mkdtempSync(join(tmpdir(), 'browser-modules-'))
const sides = {
  before: join(workspace, 'before'),
  after: join(workspace, 'after'),
}

const pathOf = (name) =>
  name.startsWith('scripts/') ? `${name}.mjs` : `web/${name}.mjs`

function prepareReference() {
  mkdirSync(sides.before)
  const archive = join(workspace, 'reference.tar')
  const served = [
    ':(glob)web/**/*.mjs',
    ':(glob)scripts/*.mjs',
    ':(glob)scripts/audit/*.mjs',
    ':(glob)scripts/era-bridge/**/*.mjs',
    'web/ui/tokens.css',
    'web/boot-screen.css',
  ]
  const generatedWeb = execFileSync(
    'git',
    ['ls-tree', '--name-only', base, 'generated/web'],
    { cwd: root, encoding: 'utf8' },
  )

  if (generatedWeb.trim()) served.push(':(glob)generated/web/**/*.mjs')
  const options = ['archive', '-o', archive, base, '--', ...served]
  execFileSync('git', options, { cwd: root })
  execFileSync('tar', ['-xf', archive, '-C', sides.before])
  copyWebDependencies(sides.before, sides.before)
  for (const name of generated)
    if (existsSync(join(root, 'web', name)))
      cpSync(join(root, 'web', name), join(sides.before, 'web', name))
  cpSync(
    join(import.meta.dirname, 'opfs-worker-double.mjs'),
    join(sides.before, 'opfs-worker.js'),
  )
  writeFileSync(join(sides.before, 'package.json'), '{"type":"module"}')
}

function copyWebDependencies(source, target) {
  const options = {
    recursive: true,
    force: false,
    filter: (path) => !extname(path) || path.endsWith('.mjs'),
  }
  const generatedWeb = join(source, 'generated/web')

  if (source !== target)
    cpSync(join(source, 'web'), join(target, 'web'), options)
  if (existsSync(generatedWeb))
    cpSync(generatedWeb, join(target, 'web'), options)
}

function prepareCandidate() {
  cpSync(sides.before, sides.after, { recursive: true })
  for (const name of new Set([...extended, ...names])) {
    const servedPath = pathOf(name)
    const sourcePath = join(candidate, servedPath)
    const storedPath = join(candidate, 'generated', servedPath)
    const existsAtPublicPath = existsSync(sourcePath)
    const isScript = name.startsWith('scripts/')
    const source = existsAtPublicPath || isScript ? sourcePath : storedPath

    cpSync(source, join(sides.after, servedPath))
  }

  copyWebDependencies(candidate, sides.after)
  cpSync(
    join(candidate, 'scripts/era-bridge'),
    join(sides.after, 'scripts/era-bridge'),
    {
      recursive: true,
      force: false,
      filter: (path) => !extname(path) || path.endsWith('.mjs'),
    },
  )
}

const addressOf = (side, name) =>
  pathToFileURL(join(sides[side], pathOf(name))).href

const load = (side, name) => import(addressOf(side, name))

const minified = (side, name) =>
  transformSync(readFileSync(join(sides[side], pathOf(name)), 'utf8'), {
    minify: true,
    format: 'esm',
    target: 'es2022',
  }).code

const show = (value) =>
  inspect(value, {
    depth: Infinity,
    maxArrayLength: Infinity,
    maxStringLength: Infinity,
    breakLength: Infinity,
  })

const withoutFolders = (text) =>
  text.replaceAll(sides.before, 'served').replaceAll(sides.after, 'served')

async function outcome(action, module, address) {
  try {
    return withoutFolders(show(await action(module, address)))
  } catch (error) {
    return withoutFolders(
      `throws ${error.name}: ${error.message} ${error.code}`,
    )
  }
}

const judge = (label, expected, actual) => ({
  refused: expected.startsWith('throws '),
  difference: expected === actual ? null : { label, expected, actual },
})

async function playInTurn(cases, [before, after]) {
  const results = []
  for (const [label, action] of cases()) {
    const expected = await outcome(action, before.module, before.address)
    const actual = await outcome(action, after.module, after.address)
    results.push(judge(label, expected, actual))
  }
  return results
}

async function playApart(cases, [before, after]) {
  const texts = []
  for (const [, action] of cases())
    texts.push(await outcome(action, before.module, before.address))
  const results = []
  for (const [label, action] of cases()) {
    const actual = await outcome(action, after.module, after.address)
    results.push(judge(label, texts[results.length], actual))
  }
  return results
}

const shape = (module) =>
  show(
    Object.entries(module).map(([name, value]) => [
      name,
      typeof value,
      typeof value === 'function' ? value.length : value,
    ]),
  )

async function compare(name) {
  const directory = join(import.meta.dirname, 'cases')
  const legacyCase = join(directory, `${name}.mjs`)
  const caseFile = existsSync(legacyCase)
    ? legacyCase
    : join(directory, `${name}.mts`)
  const {
    default: cases,
    prepare,
    loadModule = true,
  } = await import(pathToFileURL(caseFile).href)
  await prepare?.()
  const [before, after] = loadModule
    ? [await load('before', name), await load('after', name)]
    : [{}, {}]
  const differences = shape(before) === shape(after) ? [] : ['exports']
  const players = [
    { module: before, address: addressOf('before', name) },
    { module: after, address: addressOf('after', name) },
  ]
  const play = cases.apart ? playApart : playInTurn
  const results = await play(cases, players)
  for (const { difference } of results)
    if (difference) differences.push(difference)
  const refused = results.filter((result) => result.refused).length
  if (!loadModule && refused > 0)
    differences.push('A subprocess fixture failed')
  if (loadModule && refused > 0 && refused === results.length)
    differences.push('Every check failed, so nothing was compared')
  return { checked: results.length + Number(loadModule), refused, differences }
}

async function report(name) {
  const { checked, refused, differences } = await compare(name)
  const same = minified('before', name) === minified('after', name)
  console.log(
    `${differences.length ? 'DIFFERENT' : 'equal'} ${name}: ${checked} checks, ${refused} errors expected, ${same ? 'same minified code' : 'restructured code'}`,
  )
  for (const difference of differences.slice(0, 3)) console.log(difference)
  process.exit(differences.length ? 1 : 0)
}

async function playInOwnProcess(name) {
  const player = spawn(
    process.execPath,
    [import.meta.filename, playerFlag, workspace, name],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  )
  const written = []
  player.stdout.on('data', (part) => written.push(part))
  player.stderr.on('data', (part) => written.push(part))
  const [status] = await once(player, 'close')
  process.stdout.write(Buffer.concat(written))
  if (status === 0) return
  console.log(`FAILED ${name}`)
  process.exitCode = 1
}

async function playEveryModule() {
  const waiting = [...names]
  const players = Math.max(1, Math.floor(availableParallelism() / 2))
  await Promise.all(
    Array.from({ length: players }, async () => {
      while (waiting.length) await playInOwnProcess(waiting.shift())
    }),
  )
}

if (playing) await report(selection[0])
else
  try {
    prepareReference()
    prepareCandidate()
    await playEveryModule()
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
