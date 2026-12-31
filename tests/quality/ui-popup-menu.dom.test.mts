import { required } from '../../src/browser/required-value.mts'
import { userEvent } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { createPopupMenu, closeDetachedMenu } from '../../web/ui/menu.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  announceDialogClosed,
  requestDialogCancel,
  signalWindow,
} from './browser-signal-fixtures.mts'

import type {
  AnchorPair,
  MenuDocument,
  MenuSession,
  ShieldListener,
} from './ui-popup-menu.dom.test.types.mts'

declare const document: MenuDocument
declare const globalThis: { [key: symbol]: MenuSession | undefined }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('handles popup menu opening, keyboard navigation and focus scrolling', async () => {
  const frames: (() => void)[] = []

  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
    frames.push(callback)

    return frames.length
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())

  const container = document.createElement('div')
  const anchor = document.createElement('button')

  anchor.textContent = 'Actions'

  const anchorTwo = document.createElement('button')

  anchorTwo.textContent = 'Second'
  container.append(anchor, anchorTwo)
  document.body.append(container)

  const menuA = createPopupMenu({ anchor, label: 'Custom Menu' })
  const menuB = createPopupMenu({ anchor: anchorTwo, bindAnchor: false })

  anchor.disabled = true
  menuA.show()

  expect(menuA.open).toBe(false)

  anchor.disabled = false

  menuA.show()

  expect(menuA.open).toBe(true)

  menuA.show()

  expect(menuA.open).toBe(false)

  const itemOne = document.createElement('button')

  itemOne.textContent = 'Alpha'

  const itemTwo = document.createElement('button')

  itemTwo.textContent = 'Beta'
  itemTwo.setAttribute('aria-selected', 'true')
  Object.defineProperty(itemOne, 'offsetTop', { value: 0 })
  Object.defineProperty(itemTwo, 'offsetTop', { value: 100 })
  Object.defineProperty(itemTwo, 'offsetHeight', { value: 40 })
  menuA.setItems([itemOne, itemTwo])

  menuA.show()
  Object.defineProperty(menuA.list, 'clientHeight', {
    configurable: true,
    value: 50,
  })
  menuA.list.scrollTop = 20
  frames.shift()?.()
  itemTwo.focus()

  for (const [key, focused] of [
    ['ArrowUp', itemOne],
    ['ArrowDown', itemTwo],
    ['Home', itemOne],
    ['End', itemTwo],
    ['a', itemOne],
    ['z', itemOne],
  ] satisfies [string, HTMLButtonElement][]) {
    await userEvent.keyboard(key.length > 1 ? `{${key}}` : key)

    expect(document.activeElement).toBe(focused)
    expect(menuA.open).toBe(true)
  }

  await userEvent.keyboard('{Enter}')

  expect(document.activeElement).toBe(anchor)
  expect(menuA.open).toBe(false)

  menuA.show()

  expect(menuA.list.contains(document.activeElement)).toBe(true)

  await userEvent.tab()

  expect(document.activeElement).toBe(anchor)
  expect(menuA.open).toBe(false)

  menuA.show()
  document.body.focus()

  const pendingFrame = frames.shift()

  menuA.close(false)
  pendingFrame?.()
  menuA.dispose()
  menuB.dispose()
})

it('preserves the option focused before the opening frame runs', () => {
  const frames = vi.fn<(frame: () => void) => number>()

  vi.stubGlobal('requestAnimationFrame', frames)

  const { anchor } = makeAnchorPair()
  const menu = createPopupMenu({ anchor })
  const details = document.createElement('button')
  const manage = document.createElement('button')

  details.textContent = 'Details'
  manage.textContent = 'Manage troop'
  menu.setItems([details, manage])
  menu.show()

  expect(document.activeElement).toBe(details)

  manage.focus()

  const [openingFrame] = required(frames.mock.calls.at(-1), 'opening frame')

  openingFrame()

  expect(document.activeElement).toBe(manage)

  const restoreFocus = vi.spyOn(details, 'focus')
  const activeElement = vi.spyOn(document, 'activeElement', 'get')

  activeElement.mockReturnValue(anchor)
  openingFrame()
  activeElement.mockRestore()

  expect(restoreFocus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true })

  menu.dispose()
})

function makeAnchorPair(): AnchorPair {
  const container = document.createElement('div')
  const anchor = document.createElement('button')

  anchor.textContent = 'Actions'

  const anchorTwo = document.createElement('button')

  anchorTwo.textContent = 'Second'
  container.append(anchor, anchorTwo)
  document.body.append(container)

  return { container, anchor, anchorTwo }
}

it('closes popup menus on backdrop, shield, dialog, resize and detached events', async () => {
  const user = userEvent.setup()

  const pressOn: (target: Element) => Promise<void> = (target) =>
    user.pointer({ keys: '[MouseLeft>]', target })

  const sessionSymbol = Symbol.for('heroes-goonk.ui-menu')

  if (globalThis[sessionSymbol]) globalThis[sessionSymbol].installed = false

  const visualListeners: (() => void)[] = []

  vi.stubGlobal('visualViewport', {
    addEventListener: (name: string, callback: () => void) =>
      visualListeners.push(callback),
  })

  const capturedClickListeners: ShieldListener[] = []
  const origAddListener = document.addEventListener.bind(document)

  vi.spyOn(document, 'addEventListener').mockImplementation(
    (type, listener, options) => {
      if (type === 'click') capturedClickListeners.push(listener)

      return origAddListener(type, listener, options)
    },
  )

  const { container, anchor, anchorTwo } = makeAnchorPair()
  const menuA = createPopupMenu({ anchor })
  const menuB = createPopupMenu({ anchor: anchorTwo, bindAnchor: false })
  const itemOne = document.createElement('button')

  itemOne.textContent = 'Alpha'
  menuA.setItems([itemOne])

  menuA.show()
  menuA.setItems([itemOne])
  menuA.show()
  menuB.show()

  expect(menuA.open).toBe(false)
  expect(menuB.open).toBe(true)

  await user.keyboard('{Escape}')

  expect(menuB.open).toBe(false)

  menuA.show()

  const hostChild = document.createElement('span')

  menuA.host.append(hostChild)
  await pressOn(hostChild)

  expect(menuA.open).toBe(true)

  await pressOn(menuA.host)

  expect(menuA.open).toBe(false)

  menuA.show()

  for (const listener of visualListeners) listener()

  expect(menuA.open).toBe(true)

  const trustedClick = {
    isTrusted: true,
    preventDefault: vi.fn(),
    stopImmediatePropagation: vi.fn(),
  }

  capturedClickListeners.at(-1)?.(trustedClick)

  expect(trustedClick.preventDefault).toHaveBeenCalledTimes(1)

  await user.click(itemOne)

  expect(menuA.open).toBe(false)

  menuA.show()
  signalWindow('resize')

  expect(menuA.open).toBe(false)

  menuA.show()
  await pressOn(document.body)
  capturedClickListeners.at(-1)?.(trustedClick)

  expect(trustedClick.preventDefault).toHaveBeenCalledTimes(1)

  for (const listener of visualListeners) listener()

  expect(menuA.open).toBe(false)

  menuA.show()
  anchor.remove()
  closeDetachedMenu()
  document.body.append(anchor)
  menuA.show()
  anchor.remove()
  required(globalThis[sessionSymbol], 'popup session').active = null
  menuA.close(true)

  expect(menuA.open).toBe(false)

  menuA.dispose()
  menuB.dispose()
})

it('closes a popup menu only with the dialog that holds it', () => {
  const { container, anchor, anchorTwo } = makeAnchorPair()
  const menu = createPopupMenu({ anchor })

  menu.show()

  const dialogs: [HTMLElement, boolean][] = [
    [anchorTwo, true],
    [container, false],
  ]

  for (const [dialog, remains] of dialogs) {
    expect(requestDialogCancel(dialog)).toBe(remains)
    expect(menu.open).toBe(remains)
  }

  menu.show()

  for (const [dialog, remains] of dialogs) {
    announceDialogClosed(dialog)

    expect(menu.open).toBe(remains)
  }

  menu.dispose()
})
