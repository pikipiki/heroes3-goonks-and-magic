import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { stubGlobals } from './virtual-clock.mjs'

const root = resolve(import.meta.dirname, '../../../..')
const { JSDOM, VirtualConsole } = createRequire(
  join(root, 'tests/quality/package.json'),
)('jsdom')

export function openPage(markup, values = {}) {
  const failures = []
  const virtualConsole = new VirtualConsole()
  virtualConsole.on('jsdomError', ({ cause, message }) =>
    failures.push(cause?.name ?? message),
  )
  const { window } = new JSDOM(`<!doctype html><body>${markup}</body>`, {
    pretendToBeVisual: false,
    url: 'https://goonk.test/',
    virtualConsole,
  })
  const restore = stubGlobals({
    window,
    document: window.document,
    localStorage: window.localStorage,
    CustomEvent: window.CustomEvent,
    Event: window.Event,
    AbortController: window.AbortController,
    HTMLElement: window.HTMLElement,
    Element: window.Element,
    MutationObserver: window.MutationObserver,
    ...values,
  })
  return {
    window,
    document: window.document,
    failures,
    close() {
      restore()
      window.close()
    },
  }
}

export function sendEvent(window, target, type, fields, trusted = false) {
  const kind = type.startsWith('key')
    ? window.KeyboardEvent
    : type.startsWith('pointer') || type === 'click'
      ? window.PointerEvent
      : window.MouseEvent
  const event = new kind(type, { bubbles: true, cancelable: true, ...fields })
  if (!trusted) target.dispatchEvent(event)
  else {
    const [wrapper] = Object.getOwnPropertySymbols(event)
    const inner = event[wrapper]
    inner.isTrusted = true
    target[wrapper]._dispatch(inner)
  }
  return event.defaultPrevented
}

export const stableMarkup = (element) =>
  element.outerHTML.replace(/ mui-\w+/gu, '')

let copies = 0
export const freshCopy = (address) => import(`${address}?copy=${++copies}`)
