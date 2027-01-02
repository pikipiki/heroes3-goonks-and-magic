import '../../tests/quality/banner-measurement.mts'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

const [workspace, , output] = process.argv.slice(2)
if (workspace === undefined) {
  throw new Error('Missing workspace')
}

if (output === undefined) {
  throw new Error('Missing output')
}

const directory = path.join(workspace, 'work/browser-tests')
const source = 'wog-henchmen-native-e2e.mjs'
const original = await readFile(path.join(directory, source), 'utf8')
const opening = " if(process.env.CASES==='held-banner'){"
const following = " if(process.env.CASES==='banner-experience'){"
assert.equal(original.split(opening).length, 2)
const start = original.indexOf(opening)
const end = original.indexOf(following, start)
assert(end > start)
const replacement = `${opening}
  const {transferHeldBanner}=await import('./henchman-banner-transfer.mjs');
  await transferHeldBanner({browser,boot,sheet,state,command,wait,selectHeroTab,currentPage:()=>page,report,output});
 }
`
const temporary = path.join(
  directory,
  `.g2-companion-banner-${process.pid}.mjs`,
)
await writeFile(
  temporary,
  original.slice(0, start) + replacement + original.slice(end),
)
try {
  const { status } = spawnSync(process.execPath, [temporary], {
    cwd: workspace,
    env: { ...process.env, CASES: 'held-banner', REVIEW_OUTPUT: output },
    stdio: 'inherit',
  })
  assert.equal(status, 0)
} finally {
  await rm(temporary, { force: true })
}

const result: unknown = JSON.parse(
  await readFile(path.join(output, 'result.json'), 'utf8'),
)
if (typeof result !== 'object' || result === null) {
  throw new Error('Invalid result')
}

if (!('passed' in result) || !('errors' in result)) {
  throw new Error('Missing test outcome')
}

assert(result.passed)
assert.deepEqual(result.errors, [])
if (!('banner' in result) || typeof result.banner !== 'object') {
  throw new Error('Missing banner')
}

if (result.banner === null) {
  throw new Error('Empty banner')
}

if (
  !('command' in result.banner) ||
  typeof result.banner.command !== 'object'
) {
  throw new Error('Missing banner command')
}

if (result.banner.command === null) {
  throw new Error('Empty command')
}

if (!('0' in result.banner.command) || !('2' in result.banner.command)) {
  throw new Error('Incomplete banner command')
}

assert.equal(result.banner.command[0], 112)
assert.equal(result.banner.command[2], 6)
if (!('after' in result.banner) || typeof result.banner.after !== 'object') {
  throw new Error('Missing banner state')
}

if (result.banner.after === null || !('style' in result.banner.after)) {
  throw new Error('Missing banner style')
}

assert.equal(result.banner.after.style, 0)

const digest = (bytes: string | Buffer): string =>
  createHash('sha256').update(bytes).digest('hex')

const hashes: Record<string, string> = {}
for (const name of ['before-transfer.png', 'after-native-ack.png']) {
  const image = await readFile(path.join(output, name))
  assert(image.length > 0)
  hashes[name] = digest(image)
}

hashes[source] = digest(original)
await writeFile(
  path.join(output, 'witness.json'),
  JSON.stringify(hashes, null, 2) + '\n',
)
