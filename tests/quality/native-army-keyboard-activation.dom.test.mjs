import { afterEach, expect, it, vi } from 'vitest'
import { bindPress, protectTouchClicks } from '../../web/mobile-press.mjs'
import { guardOnlineNameKeyboard } from '../../web/online-login.mjs'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

function sendKey(target, type, key) {
  const activation = new KeyboardEvent(type, {
    key,
    cancelable: true,
    bubbles: true,
  })
  target.dispatchEvent(activation)
  return activation
}

function mountKeyboardBoundary(markup) {
  const root = document.createElement('main')
  root.id = 'mobile-app'
  root.innerHTML = markup
  document.body.append(root)
  guardOnlineNameKeyboard({
    document,
    addEventListener: (type, handler) =>
      root.addEventListener(type, handler, true),
  })
  const engineKeys = vi.fn((event) => event.preventDefault())
  root.addEventListener('keydown', engineKeys, true)
  root.addEventListener('keyup', engineKeys, true)
  return { root, engineKeys }
}

it('preserves native button activation while keeping deployment keys from the engine', () => {
  const { root, engineKeys } = mountKeyboardBoundary(
    '<section class="troop-deployment-page"><button>Return</button></section>',
  )
  const button = root.querySelector('button')
  expect(sendKey(button, 'keydown', 'Enter').defaultPrevented).toBe(false)
  protectTouchClicks(root)
  for (const key of ['Enter', ' ']) {
    expect(sendKey(button, 'keydown', key).defaultPrevented).toBe(false)
  }
  expect(engineKeys).not.toHaveBeenCalled()
})

it('keeps focused army actions independent of the engine key handler', () => {
  const { root, engineKeys } = mountKeyboardBoundary(
    '<div class="hero-army-dock-tools"><button>More</button></div><button>Other</button>',
  )
  const [more, outside] = root.querySelectorAll('button')
  protectTouchClicks(root)
  const opened = vi.fn()
  bindPress(more, opened)
  more.focus()
  expect(sendKey(more, 'keydown', 'Enter').defaultPrevented).toBe(false)
  expect(sendKey(more, 'keyup', ' ').defaultPrevented).toBe(false)
  expect(engineKeys).not.toHaveBeenCalled()
  more.click()
  expect(opened).toHaveBeenCalledOnce()

  outside.focus()
  const engineEvent = sendKey(outside, 'keydown', 'Enter')
  expect(engineKeys).toHaveBeenCalledExactlyOnceWith(engineEvent)
  expect(engineEvent.defaultPrevented).toBe(true)
})
