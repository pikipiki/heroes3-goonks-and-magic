import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [workspace, fixtures, raw] = process.argv.slice(2)
const cli = join(workspace, 'tests/quality/compare-storybook.mjs')
const current = join(workspace, 'tests/quality/storybook-static')
const reference = join(fixtures, 'reference')
const bad = join(fixtures, 'missing-resource')
const comparison = join(fixtures, 'expected-comparison')
const pageFailure = join(fixtures, 'expected-page-failure')
const ioFailure = join(fixtures, 'expected-io-failure')
const preload = join(workspace, 'tests/quality/native-fixtures/storybook-chromium-observer.mjs')
const resourceFailure = join(fixtures, 'expected-resource-failure')

function execute(args, status, observe = false) {
  const loaders = observe ? ['--import', preload] : []
  const result = spawnSync(process.execPath, [...loaders, cli, ...args], {
    cwd: workspace,
    encoding: 'utf8',
    env: { ...process.env, GOONK_VISUAL_CHANGES: '', NODE_V8_COVERAGE: raw },
    timeout: 240_000,
  })
  assert.ifError(result.error)
  assert.equal(result.status, status, result.stderr + result.stdout)
  return result
}

function createBuild(directory, color, broken = false) {
  mkdirSync(directory)
  const html = `<!doctype html><html lang="en"><meta charset="utf-8">
  <link rel="stylesheet" href="${broken ? 'missing.css' : 'story.css'}">
  <main><img src="swatch.svg" alt="" width="4" height="4"><input type="number" aria-label="Quantity" value="1">
  <button type="button">Recruter</button><button type="button">Recruit</button>
  <dialog aria-label="Confirmation">Recruitment confirmation</dialog></main>
  <script src="story.js"></script></html>`
  writeFileSync(join(directory, 'iframe.html'), html)
  writeFileSync(join(directory, 'swatch.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4" fill="navy"/></svg>')
  writeFileSync(join(directory, 'story.css'), `main{background:${color};padding:24px}`)
  writeFileSync(join(directory, 'story.js'), `
    const dialog = document.querySelector('dialog')
    for (const button of document.querySelectorAll('button')) {
      button.addEventListener('click', () => dialog.showModal())
    }
    const blocked = new Image()
    blocked.src = 'https://fixture.invalid/discard.png'
  `)
}

createBuild(reference, '#102030')
createBuild(current, '#102030')
createBuild(bad, '#102030', true)
assert.match(execute([], 1).stderr, /Usage: compare-storybook\.mjs/)
assert.match(execute([reference, resourceFailure, bad], 1).stderr, /404.*missing\.css/)
assert.match(execute([reference, comparison], 0, true).stdout, /40 Storybook comparisons, 0 differences/)
const report = join(comparison, 'report.json')
const readReport = () => JSON.parse(readFileSync(report, 'utf8'))
assert.equal(readReport().length, 40)
assert.ok(readReport().every(({ changedPixels }) => changedPixels === 0))
assert.equal(readdirSync(comparison).filter((name) => name.endsWith('.png')).length, 80)
writeFileSync(join(current, 'story.css'), 'main{background:#ffdfbf;padding:24px}')
assert.match(execute([reference, comparison, current], 1).stdout, /40 Storybook comparisons, 40 differences/)
assert.ok(readReport().every(({ changedPixels }) => changedPixels > 32))
assert.equal(readdirSync(comparison).filter((name) => name.endsWith('-diff.png')).length, 40)
console.log('Comparator CLI verified with deterministic miniature Storybook builds.')

const configuredScript = readFileSync(join(current, 'story.js'), 'utf8')
writeFileSync(join(current, 'story.js'), configuredScript + "\nthrow new Error('story fixture runtime failure')\n")
assert.match(execute([reference, pageFailure, current], 1).stderr, /story fixture runtime failure/)
mkdirSync(join(bad, 'missing.css'))
assert.match(execute([reference, ioFailure, bad], 1).stderr, /EISDIR/)
