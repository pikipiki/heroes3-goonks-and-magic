import { execFileSync } from 'node:child_process'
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
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { inspect } from 'node:util'

const root = resolve(import.meta.dirname, '../../../..')
const { transformSync } = createRequire(join(root, 'package.json'))('esbuild')
const [base, candidate, ...selection] = process.argv.slice(2)
if (!base || !candidate)
  throw new Error('Usage: compare.mjs <reference SHA> <candidate> [module…]')
const available = readdirSync(join(import.meta.dirname, 'cases'), {
  recursive: true,
})
  .filter((name) => name.endsWith('.mjs'))
  .map((name) => name.slice(0, -'.mjs'.length))
  .sort()
const names = selection.length ? selection : available
const extended = ['timed-wait']
const generated = ['ui/mui-runtime.mjs', 'ui/radar-runtime.mjs']
const workspace = mkdtempSync(join(tmpdir(), 'browser-modules-'))
const sides = {
  before: join(workspace, 'before'),
  after: join(workspace, 'after'),
}

function prepareReference() {
  mkdirSync(sides.before)
  const archive = join(workspace, 'reference.tar')
  const options = ['archive', '-o', archive, base, '--', ':(glob)web/**/*.mjs']
  execFileSync('git', options, { cwd: root })
  execFileSync('tar', ['-xf', archive, '-C', sides.before])
  for (const name of generated)
    if (existsSync(join(root, 'web', name)))
      cpSync(join(root, 'web', name), join(sides.before, 'web', name))
}

function prepareCandidate() {
  cpSync(sides.before, sides.after, { recursive: true })
  for (const name of new Set([...extended, ...names]))
    cpSync(
      join(candidate, 'web', `${name}.mjs`),
      join(sides.after, 'web', `${name}.mjs`),
    )
  cpSync(join(candidate, 'web'), join(sides.after, 'web'), {
    recursive: true,
    force: false,
    filter: (path) => !extname(path) || path.endsWith('.mjs'),
  })
}

const addressOf = (side, name) =>
  pathToFileURL(join(sides[side], 'web', `${name}.mjs`)).href

const load = (side, name) => import(addressOf(side, name))

const minified = (side, name) =>
  transformSync(readFileSync(join(sides[side], 'web', `${name}.mjs`), 'utf8'), {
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

async function outcome(action, module, address) {
  try {
    return show(await action(module, address))
  } catch (error) {
    return `throws ${error.name}: ${error.message} ${error.code}`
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
  const [before, after] = [
    await load('before', name),
    await load('after', name),
  ]
  const { default: cases } = await import(`./cases/${name}.mjs`)
  const differences = shape(before) === shape(after) ? [] : ['exports']
  const sides = [
    { module: before, address: addressOf('before', name) },
    { module: after, address: addressOf('after', name) },
  ]
  const play = cases.apart ? playApart : playInTurn
  const results = await play(cases, sides)
  for (const { difference } of results)
    if (difference) differences.push(difference)
  const refused = results.filter((result) => result.refused).length
  const checked = results.length + 1
  return { checked, refused, differences }
}

try {
  prepareReference()
  prepareCandidate()
  for (const name of names) {
    const { checked, refused, differences } = await compare(name)
    const same = minified('before', name) === minified('after', name)
    console.log(
      `${differences.length ? 'DIFFERENT' : 'equal'} ${name}: ${checked} checks, ${refused} errors expected, ${same ? 'same minified code' : 'restructured code'}`,
    )
    for (const difference of differences.slice(0, 3)) console.log(difference)
    if (differences.length) process.exitCode = 1
  }
} finally {
  rmSync(workspace, { recursive: true, force: true })
}
