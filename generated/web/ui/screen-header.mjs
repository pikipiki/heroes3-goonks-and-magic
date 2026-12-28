import { readMessage } from './mui-runtime.mjs'
import { getLanguage } from '../locale-state.mjs'
import { bindPress } from '../mobile-press.mjs'
import { required } from '../required-value.mjs'
import { createMaterialElement } from './mui-runtime.mjs'
import { decorateButton, uiText } from './primitives.mjs'
const BACK_PATTERN = /^(?:[←↩↵↶⬅🔙]\s*)?(?:Back|Retour)$/iu
const CROSS_PATTERN = /^[✕×✖]$/u
const CLOSE_GLYPH = '✕'
export function findScreenElement(root, selector) {
  return selector ? root.querySelector(selector) : null
}
function previousAction(button) {
  const title = required(button.textContent, 'action text').trim()
  return BACK_PATTERN.test(title)
}
function sameAction(first, second) {
  const attrs = [...first.attributes].filter(
    (attr) =>
      attr.name.startsWith('data-') && !attr.name.startsWith('data-ui-'),
  )
  return (
    attrs.length > 0 &&
    attrs.every((attr) => second.getAttribute(attr.name) === attr.value)
  )
}
export function ensureScreenDock(root, contract) {
  const existing = findScreenElement(root, contract.dock)
  if (existing) {
    return existing
  }
  const dock = document.createElement('footer')
  dock.className = 'ui-action-dock'
  const container = root.matches('.online-login')
    ? required(root.querySelector('form'), 'online login form')
    : root
  container.append(dock)
  return dock
}
function wireSyntheticClose(root, header, contract, source) {
  if (previousAction(source)) {
    source.dataset.uiHeaderClose = 'true'
    source.textContent = CLOSE_GLYPH
    header.append(source)
    return source
  }
  const control = createMaterialElement('button')
  control.type = 'button'
  control.textContent = CLOSE_GLYPH
  control.dataset.uiHeaderClose = 'true'
  function closeScreen() {
    const current = findScreenElement(root, contract.close)
    if (current && !current.disabled) {
      current.click()
    }
  }
  bindPress(control, closeScreen)
  header.append(control)
  return control
}
function relocateBackButtons(root, buttons, contract, close) {
  let current = close
  for (const button of buttons) {
    if (!previousAction(button)) {
      continue
    }
    if (!current) {
      current = button
      button.dataset.uiHeaderClose = 'true'
      button.textContent = CLOSE_GLYPH
    } else if (button !== current) {
      const dock = ensureScreenDock(root, contract)
      const candidates = Array.from(dock.querySelectorAll('button'))
      const other = candidates.find((candidate) =>
        sameAction(button, candidate),
      )
      if (other) {
        button.classList.add('ui-header-return')
      } else {
        dock.append(button)
      }
    }
  }
  return current
}
function decorateClose(close, source) {
  close.classList.add('ui-header-close-control')
  if (close.textContent !== CLOSE_GLYPH) {
    close.textContent = CLOSE_GLYPH
  }
  decorateButton(close, { icon: true })
  close.setAttribute('aria-label', readMessage('common.close', getLanguage()))
  const isReplacement =
    close.dataset.uiHeaderClose === 'true' && source !== close
  const hasSeparateSource = isReplacement && source !== null
  if (hasSeparateSource && close.disabled !== source.disabled) {
    close.disabled = source.disabled
  }
}
export function applyScreenHeader(root, header, contract) {
  const buttons = Array.from(header.querySelectorAll('button'))
  let close = buttons.find(
    (button) =>
      CROSS_PATTERN.test(required(button.textContent, 'action text').trim()) ||
      button.dataset.uiHeaderClose === 'true',
  )
  const source = findScreenElement(root, contract.close)
  const isExternal = source !== null && !header.contains(source)
  const needsClose = !close && isExternal
  if (needsClose && !source.hasAttribute('data-ui-dock-exit')) {
    close = wireSyntheticClose(root, header, contract, source)
  }
  close = relocateBackButtons(root, buttons, contract, close)
  if (close) {
    decorateClose(close, source)
  }
}
export function normalizeBackLabels(root) {
  for (const button of root.querySelectorAll('button')) {
    if (previousAction(button)) {
      const label = uiText('Back', 'Retour')
      if (button.textContent !== label) {
        button.textContent = label
      }
      button.classList.add('back-button')
    }
  }
}
