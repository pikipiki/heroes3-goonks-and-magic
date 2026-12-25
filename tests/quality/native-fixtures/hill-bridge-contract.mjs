import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import { findBrowserModuleFile } from '../../../scripts/browser-module-resolution.mts'

const [workspace] = process.argv.slice(2)
const bridgeFile = findBrowserModuleFile(workspace, 'web/hill-fort-bridge.mjs')
const bridgeUrl = pathToFileURL(bridgeFile).href
const viewStub = `export function createHillFort(options) {
  return globalThis.hillFortContractView(options)
}`
const hook = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === './hill-fort.mjs' && context.parentURL === bridgeUrl) {
      return {
        shortCircuit: true,
        url: 'data:text/javascript,' + encodeURIComponent(viewStub),
      }
    }
    return next(specifier, context)
  },
})
const { createHillFortBridge } = await import(bridgeUrl)
hook.deregister()

let now = 100
let active = 'navigation'
const lifecycle = []
const updates = []
const requests = []
const paints = []
const navigation = {
  replaceWith(anchor) {
    assert.equal(anchor, marker)
    active = 'anchor'
    lifecycle.push('detach')
  },
}
const marker = {
  replaceWith(control) {
    assert.equal(control, navigation)
    active = 'navigation'
    lifecycle.push('restore')
  },
}
const root = {
  querySelector(selector) {
    assert.equal(selector, '.mobile-nav')
    return navigation
  },
  ownerDocument: {
    createComment() {
      return marker
    },
  },
}

const window = new EventTarget()
const engine = () => ({
  _vcmiMobileHillFort: (...argumentsList) => requests.push(argumentsList),
})
window.Module = engine()
let issueCommand
let current = { mode: 'map' }
const view = (options) => {
  assert.equal(options.root, root)
  issueCommand = options.command
  return {
    update: (state) => updates.push(state),
    paint: (source) => {
      paints.push(source)
      return true
    },
  }
}

function announce(name, detail) {
  window.dispatchEvent(new CustomEvent(name, { detail }))
}

const installed = {
  window,
  performance: { now: () => now },
  hillFortContractView: view,
}
const saved = Object.keys(installed).map((name) => [
  name,
  Object.getOwnPropertyDescriptor(globalThis, name),
])
try {
  for (const [name, value] of Object.entries(installed)) {
    Object.defineProperty(globalThis, name, { configurable: true, value })
  }
  const bridge = createHillFortBridge({ root, getState: () => current })
  const frame = {}
  announce('goonk-state', { windowToken: 1 })
  assert.equal(bridge.paint(frame), false)
  current = { mode: 'dialog', dialogKind: 'town', windowToken: 7 }
  assert.equal(bridge.paint(frame), false)
  current = { mode: 'dialog', dialogPresentation: 'screen', windowToken: 7 }
  assert.equal(bridge.paint(frame), false)
  current = { mode: 'dialog', windowToken: 'invalid' }
  assert.equal(bridge.paint(frame), false)
  current = { mode: 'dialog', windowToken: 7 }
  window.Module = undefined
  assert.equal(bridge.paint(frame), false)
  window.Module = engine()

  assert.equal(bridge.paint(frame), false)
  assert.deepEqual(requests, [[0, 0, 0, 7]])
  assert.equal(bridge.paint(frame), false)
  announce('goonk-hill-fort', {
    action: 0,
    windowToken: 6,
    quote: { ignored: true },
  })
  assert.equal(bridge.paint(frame), false)
  assert.equal(requests.length, 1)
  issueCommand(1, 4, 12, 7)
  assert.deepEqual(requests.at(-1), [1, 4, 12, 7])
  announce('goonk-hill-fort', {
    action: 0,
    windowToken: 7,
    quote: { ignored: true },
  })
  assert.equal(bridge.paint(frame), false)
  const quote = { available: true }
  const operation = { status: 'done' }
  announce('goonk-hill-fort', { action: 1, windowToken: 7, quote, operation })
  assert.equal(bridge.paint(frame), true)
  assert.equal(active, 'anchor')
  assert.deepEqual(updates.at(-1), {
    ...current,
    hillFort: quote,
    hillFortOperation: operation,
  })
  assert.deepEqual(paints, [frame])
  issueCommand(2, 4, 12, 7)
  assert.equal(bridge.paint(frame), true)
  assert.equal(updates.at(-1).hillFortOperation, undefined)

  announce('goonk-state', { windowToken: 7 })
  assert.equal(active, 'anchor')
  announce('goonk-hill-fort', { action: 2, windowToken: 7 })
  assert.equal(bridge.paint(frame), false)
  assert.equal(active, 'navigation')
  assert.deepEqual(lifecycle, ['detach', 'restore'])

  current = { mode: 'dialog', windowToken: 8 }
  assert.equal(bridge.paint(frame), false)
  announce('goonk-hill-fort', { action: 0, windowToken: 8, quote })
  now += 160
  assert.equal(bridge.paint(frame), true)
  assert.deepEqual(requests.at(-1), [0, 0, 0, 8])
  announce('goonk-state', { windowToken: 99 })
  assert.equal(active, 'navigation')
  assert.deepEqual(updates.at(-1), {})

  assert.equal(bridge.paint(frame), false)
  window.Module = {}
  assert.equal(bridge.paint(frame), false)
  issueCommand(2, 4, 12, 8)
  window.Module = undefined
  issueCommand(2, 4, 12, 8)
  assert.equal(active, 'navigation')
} finally {
  for (const [name, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else delete globalThis[name]
  }
}

console.log(
  'Hill fort bridge request throttling, acknowledgements and navigation restoration verified.',
)
