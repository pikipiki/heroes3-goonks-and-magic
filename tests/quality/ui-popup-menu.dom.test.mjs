import { it, expect, vi, afterEach } from 'vitest'
import { createPopupMenu, closeDetachedMenu } from '../../web/ui/menu.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('handles popup menu opening, keyboard navigation and focus scrolling', () => {
  const frames = []
  vi.stubGlobal('requestAnimationFrame', (callback) => {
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
  for (const key of [
    'ArrowUp',
    'ArrowDown',
    'Home',
    'End',
    'a',
    'z',
    'Enter',
    'Tab',
  ]) {
    menuA.list.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true }),
    )
  }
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
  const frames = vi.fn()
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
  const [openingFrame] = frames.mock.calls.at(-1)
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

function makeAnchorPair() {
  const container = document.createElement('div')
  const anchor = document.createElement('button')
  anchor.textContent = 'Actions'
  const anchorTwo = document.createElement('button')
  anchorTwo.textContent = 'Second'
  container.append(anchor, anchorTwo)
  document.body.append(container)
  return { container, anchor, anchorTwo }
}

it('closes popup menus on backdrop, shield, dialog, resize and detached events', () => {
  const sessionSymbol = Symbol.for('heroes-goonk.ui-menu')
  if (globalThis[sessionSymbol]) globalThis[sessionSymbol].installed = false
  const visualListeners = []
  vi.stubGlobal('visualViewport', {
    addEventListener: (name, callback) => visualListeners.push(callback),
  })
  const capturedClickListeners = []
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

  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  )
  expect(menuB.open).toBe(false)

  menuA.show()
  const hostChild = document.createElement('span')
  menuA.host.append(hostChild)
  hostChild.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  expect(menuA.open).toBe(true)
  menuA.host.dispatchEvent(new Event('pointerdown', { bubbles: false }))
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
  itemOne.click()
  expect(menuA.open).toBe(false)

  menuA.show()
  container.dispatchEvent(
    new Event('cancel', { bubbles: true, cancelable: true }),
  )
  menuA.show()
  container.dispatchEvent(new Event('close', { bubbles: true }))
  menuA.show()
  window.dispatchEvent(new Event('resize'))
  menuA.show()
  document.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  capturedClickListeners.at(-1)?.(trustedClick)
  for (const listener of visualListeners) listener()
  expect(menuA.open).toBe(false)

  menuA.show()
  anchor.remove()
  closeDetachedMenu()
  document.body.append(anchor)
  menuA.show()
  anchor.remove()
  globalThis[sessionSymbol].active = null
  menuA.close(true)
  expect(menuA.open).toBe(false)

  menuA.dispose()
  menuB.dispose()
})
