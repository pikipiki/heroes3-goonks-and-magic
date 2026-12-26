import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const quality = resolve(import.meta.dirname, '../../../../tests/quality')
const { JSDOM, VirtualConsole } = createRequire(join(quality, 'package.json'))(
  'jsdom',
)
const { window } = new JSDOM('<!doctype html><body></body>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
  virtualConsole: new VirtualConsole(),
})
const replaced = new Set([
  'AbortController',
  'AbortSignal',
  'CustomEvent',
  'Event',
  'EventTarget',
  'localStorage',
  'navigator',
])

for (const name of Object.getOwnPropertyNames(window))
  if (replaced.has(name) || !(name in globalThis))
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value: window[name],
    })
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  writable: true,
  value: globalThis,
})
for (const name of [
  'addEventListener',
  'removeEventListener',
  'dispatchEvent',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
])
  globalThis[name] = window[name].bind(window)
window.Element.prototype.getClientRects = function getClientRects() {
  return this.isConnected ? [this.getBoundingClientRect()] : []
}
window.HTMLImageElement.prototype.decode = () => Promise.resolve()

const firstFocus = document.createElement('button')
document.body.append(firstFocus)
firstFocus.focus()
firstFocus.matches(':focus-visible')
firstFocus.remove()
window.CSSStyleDeclaration.prototype[Symbol.iterator] ??= function* styles() {
  for (let index = 0; index < this.length; index++) yield this[index]
}
