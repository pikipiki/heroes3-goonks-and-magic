import { nativeBattleClose } from './battle-scene.mjs'
import { bindPress } from './mobile-press.mjs'
import { createUIElement } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
function viewLabel(options) {
  const { portrait, vertical, width, height, view, language } = options
  if (portrait) {
    const message = vertical
      ? 'battleSettings.classic'
      : 'battleSettings.vertical'
    return readMessage(message, language)
  }
  const close = nativeBattleClose(width, height, view)
  const message = close
    ? 'mobileShell.fullBattleView'
    : 'mobileShell.closeBattleView'
  return readMessage(message, language)
}
export function createMobileBattleViewControl(anchor, toggleView) {
  let button
  function addButton() {
    const control = createUIElement('button')
    control.className = 'battle-view'
    control.dataset.ui = 'battle-view'
    control.setAttribute(
      'aria-label',
      readMessage('mobileShell.switchBattleView', 'fr'),
    )
    bindPress(control, () => {
      if (control === button) {
        toggleView()
      }
    })
    button = control
    anchor.before(control)
    return control
  }
  function sync(options) {
    if (!options) {
      button?.remove()
      button = undefined
      return
    }
    const control = button ?? addButton()
    const text = viewLabel(options)
    if (control.textContent !== text) {
      control.textContent = text
    }
    const pressed = String(
      options.portrait ? options.vertical : options.view === 'whole',
    )
    if (control.getAttribute('aria-pressed') !== pressed) {
      control.setAttribute('aria-pressed', pressed)
    }
  }
  return { sync }
}
