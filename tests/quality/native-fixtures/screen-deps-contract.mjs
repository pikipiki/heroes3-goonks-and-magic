import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { EventEmitter } from 'node:events'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const [workspace] = process.argv.slice(2)
const requireQuality = createRequire(
  join(workspace, 'tests/quality/package.json'),
)
const { JSDOM } = requireQuality('jsdom')
const source = pathToFileURL(
  join(workspace, 'work/browser-tests/screen-dependency-recorder.mjs'),
)
const { recordScreenDependencies } = await import(source.href)

class PageContract extends EventEmitter {
  constructor() {
    super()
    this.frame = {}
  }

  async addInitScript(install) {
    install()
  }

  mainFrame() {
    return this.frame
  }

  async evaluate(run) {
    return run()
  }

  request(path, { navigation = false, frame = this.frame } = {}) {
    this.emit('request', {
      isNavigationRequest: () => navigation,
      frame: () => frame,
      url: () => new URL(path, 'http://fixture.test').href,
    })
  }
}

async function verifyRequests(recorder, page, directory) {
  page.request('/web/old.css')
  page.request('/test', { navigation: true })
  page.request('/web/new.css')
  page.request('/web/sheet.js', { navigation: true, frame: {} })
  page.request('/nested/web/icons.png?variant=1')
  page.request('/ignored.css')
  page.request('/web/new.css')
  await recorder.write('captures/home.png')
  const result = JSON.parse(
    readFileSync(join(directory, 'deps-home.json'), 'utf8'),
  )
  assert.deepEqual(result.files, [
    'web/icons.png',
    'web/new.css',
    'web/sheet.js',
  ])
  assert.deepEqual(result.tokens, [...new Set(result.tokens)].sort())
  for (const token of [
    'tag:html',
    'tag:section',
    'id:seed',
    'class:initial',
    'attr:aria-label',
  ]) {
    assert.ok(result.tokens.includes(token), token)
  }
}

async function verifyMutation(recorder, document, directory) {
  const panel = document.createElement('article')
  panel.className = 'arrived'
  panel.append(
    document.createTextNode('transient text'),
    document.createElement('strong'),
  )
  document.body.append(panel, document.createTextNode('body text'))
  panel.setAttribute('data-contract', 'visible')
  await Promise.resolve()
  panel.remove()
  await recorder.write('temporary')
  const { tokens } = JSON.parse(
    readFileSync(join(directory, 'deps-temporary.json'), 'utf8'),
  )
  for (const token of [
    'tag:article',
    'tag:strong',
    'class:arrived',
    'attr:data-contract',
  ]) {
    assert.ok(tokens.includes(token), token)
  }
  assert.ok(!tokens.includes('tag:undefined'))
}

const fixture = new JSDOM(
  '<section id="seed" class="initial" aria-label="Seed"></section>',
)
const directory = mkdtempSync(join(tmpdir(), 'goonk-dependency-contract-'))
const page = new PageContract()
const globals = {
  window: fixture.window,
  document: fixture.window.document,
  MutationObserver: fixture.window.MutationObserver,
}
const previous = Object.entries(globals).map(([name]) => [
  name,
  Object.getOwnPropertyDescriptor(globalThis, name),
])
const incoming = process.env.UI_DEPENDENCY_DIR
try {
  delete process.env.UI_DEPENDENCY_DIR
  assert.equal(await recordScreenDependencies(page), null)
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { configurable: true, value })
  }
  process.env.UI_DEPENDENCY_DIR = directory
  const recorder = await recordScreenDependencies(page)
  await verifyRequests(recorder, page, directory)
  await verifyMutation(recorder, fixture.window.document, directory)
} finally {
  fixture.window.close()
  rmSync(directory, { recursive: true, force: true })
  if (incoming === undefined) delete process.env.UI_DEPENDENCY_DIR
  else process.env.UI_DEPENDENCY_DIR = incoming
  for (const [name, descriptor] of previous) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else delete globalThis[name]
  }
}

console.log(
  'Screen dependencies verified for navigation, mapped resources and detached DOM.',
)
