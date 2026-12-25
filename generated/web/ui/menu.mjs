import { createMaterialMenu } from './mui-runtime.mjs'
import { bindPress } from '../mobile-press.mjs'
import { required } from '../required-value.mjs'
const sessionKey = Symbol.for('heroes-goonk.ui-menu')
const page = globalThis
const session = (page[sessionKey] ??= {
  active: null,
  shieldUntil: 0,
  installed: false,
  serial: 0,
})
export function releasePopupClickShield() {
  session.shieldUntil = 0
}
export function closeDetachedMenu() {
  if (session.active && !session.active.anchor.isConnected)
    session.active.close(false)
}
function onDocumentKeydown(event) {
  releasePopupClickShield()
  if (session.active && event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    session.active.close()
  }
}
function onDocumentClick(event) {
  if (event.isTrusted && performance.now() < session.shieldUntil) {
    event.preventDefault()
    event.stopImmediatePropagation()
  }
}
const surrounds = ({ target }, { anchor }) =>
  [target]
    .filter((node) => node instanceof Node)
    .some((node) => node.contains(anchor))
function onDocumentCancel(event) {
  if (session.active && surrounds(event, session.active)) {
    event.preventDefault()
    session.active.close()
  }
}
function onDocumentClose(event) {
  if (session.active && surrounds(event, session.active)) {
    session.active.close(false)
  }
}
function onWindowResize() {
  session.active?.close()
}
function onVisualViewportResize() {
  if (session.active && performance.now() >= session.shieldUntil)
    session.active.close()
}
function installEvents() {
  if (session.installed) return
  session.installed = true
  document.addEventListener('pointerdown', releasePopupClickShield, true)
  document.addEventListener('keydown', onDocumentKeydown, true)
  document.addEventListener('click', onDocumentClick, true)
  document.addEventListener('cancel', onDocumentCancel, true)
  document.addEventListener('close', onDocumentClose, true)
  window.addEventListener('resize', onWindowResize)
  window.visualViewport?.addEventListener('resize', onVisualViewportResize)
}
const itemsOf = (list) => [
  ...list.querySelectorAll(
    'button:not(:disabled),[role=option]:not([aria-disabled=true])',
  ),
]
function focusItem(list, index) {
  const items = itemsOf(list)
  const item = items[Math.max(0, Math.min(index, items.length - 1))]
  if (!item) return
  item.focus({ preventScroll: true })
  const { offsetTop: top, offsetHeight: height } = item
  if (top < list.scrollTop) list.scrollTop = top
  else if (top + height > list.scrollTop + list.clientHeight)
    list.scrollTop = top + height - list.clientHeight
}
const focusedIndex = (items) =>
  items.findIndex((item) => item === document.activeElement)
function indexAfterKey(list, key) {
  const items = itemsOf(list)
  if (key === 'Home') return 0
  if (key === 'End') return items.length - 1
  if (key === 'ArrowDown') return focusedIndex(items) + 1
  return key === 'ArrowUp' ? focusedIndex(items) - 1 : null
}
function focusByLetter(list, event) {
  if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey)
    return
  const items = itemsOf(list)
  const start = focusedIndex(items) + 1
  const letter = event.key.toLocaleLowerCase()
  const match = [...items.slice(start), ...items.slice(0, start)].findIndex(
    (item) => item.textContent.trim().toLocaleLowerCase().startsWith(letter),
  )
  if (match < 0) return
  event.preventDefault()
  focusItem(list, (start + match) % items.length)
}
function followKeys(list, anchor, close) {
  list.addEventListener('keydown', (event) => {
    const index = indexAfterKey(list, event.key)
    if (index !== null) {
      event.preventDefault()
      event.stopPropagation()
      focusItem(list, index)
    } else if (event.key === 'Tab') {
      close(false)
      anchor.focus({ preventScroll: true })
    } else focusByLetter(list, event)
  })
}
function createHost(container, className) {
  const host = document.createElement('span')
  host.className = `ui-menu-mount ${className}`
  host.style.display = 'contents'
  required(container, 'menu container').append(host)
  return host
}
function announceItems(list, role, label) {
  if (role === 'menu')
    for (const item of list.querySelectorAll('button:not([role])'))
      item.setAttribute('role', 'menuitem')
  list.setAttribute('aria-label', String(label))
}
function closeFromBackdrop(host, close) {
  host.addEventListener('pointerdown', (event) => {
    if (event.target !== host) return
    event.preventDefault()
    event.stopPropagation()
    close()
  })
}
function focusSelected(list, isOpen) {
  const selected = itemsOf(list).findIndex(
    (item) => item.getAttribute('aria-selected') === 'true',
  )
  focusItem(list, selected)
  return requestAnimationFrame(() => {
    if (isOpen() && !list.contains(document.activeElement))
      focusItem(list, selected)
  })
}
export function createPopupMenu({
  anchor,
  container = anchor.parentElement,
  role = 'menu',
  className = '',
  label = () => anchor.getAttribute('aria-label') || anchor.textContent,
  bindAnchor = true,
  placement,
}) {
  installEvents()
  const host = createHost(container, className)
  const material = createMaterialMenu(host, {
    anchor,
    container,
    role,
    label,
    className,
    placement,
    onClose: () => close(),
  })
  const { list } = material
  list.id = `ui-menu-${++session.serial}`
  anchor.setAttribute('aria-controls', list.id)
  let open = false
  let focusFrame = 0
  function close(restore = true) {
    if (!open) return
    open = false
    cancelAnimationFrame(focusFrame)
    session.shieldUntil = performance.now() + 900
    material.close()
    anchor.setAttribute('aria-expanded', 'false')
    if (session.active === menu) session.active = null
    if (restore && anchor.isConnected) anchor.focus({ preventScroll: true })
  }
  function show() {
    if (anchor.disabled) return
    if (open) {
      close()
      return
    }
    session.active?.close(false)
    anchor.focus({ preventScroll: true })
    open = true
    session.active = menu
    session.shieldUntil = performance.now() + 900
    announceItems(list, role, typeof label === 'function' ? label() : label)
    anchor.setAttribute('aria-expanded', 'true')
    material.show()
    focusFrame = focusSelected(list, () => open)
  }
  closeFromBackdrop(host, close)
  list.addEventListener('click', () => close(false))
  followKeys(list, anchor, close)
  if (bindAnchor) bindPress(anchor, show)
  anchor.setAttribute('aria-haspopup', role)
  anchor.setAttribute('aria-expanded', 'false')
  const menu = {
    anchor,
    host,
    list,
    show,
    close,
    get open() {
      return open
    },
    setItems(items) {
      if (open) close(false)
      list.replaceChildren(...items)
    },
    dispose() {
      close(false)
      material.dispose()
      host.remove()
    },
  }
  return menu
}
