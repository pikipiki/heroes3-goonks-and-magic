import { afterAll, afterEach, vi } from 'vitest'
import { createWogOptions } from '../../web/wog-options.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { renderMarkup } from '../../web/ui/material-components.mjs'
import { localeSession } from '../../web/locale-state.mjs'

const styleIterator = CSSStyleDeclaration.prototype[Symbol.iterator]
CSSStyleDeclaration.prototype[Symbol.iterator] ??= function* styles() {
  for (let index = 0; index < this.length; index++) yield this[index]
}
afterAll(() => {
  CSSStyleDeclaration.prototype[Symbol.iterator] = styleIterator
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

export function mountOptions() {
  const menu = document.createElement('div')
  menu.innerHTML = '<div class="lobby-extra-options"></div>'
  document.body.append(menu)
  const command = vi.fn()
  const onChange = vi.fn()
  const options = createWogOptions({ menu, command, onChange })
  const form = () => menu.querySelector('.wog-options')
  const input = (index, value) =>
    form().querySelector(`input[data-wog-option="${index}"][value="${value}"]`)
  const choose = (index, value) => {
    const radio = input(index, value)
    radio.checked = true
    radio.dispatchEvent(new Event('change', { bubbles: true }))
  }
  const addFollowingSetting = () => {
    const control = document.createElement('button')
    control.type = 'button'
    control.textContent = 'Other settings'
    menu.firstElementChild.append(control)
    return control
  }
  const replaceSettingsShell = () =>
    renderMarkup(menu, '<div class="lobby-extra-options"></div>')
  return {
    replaceSettingsShell,
    menu,
    command,
    onChange,
    options,
    form,
    input,
    choose,
    addFollowingSetting,
  }
}

export const lobby = (wogOptions = [1, 0, -1, 1, 0, 1], extra = {}) => ({
  mode: 'lobby',
  lobbyReady: true,
  wogOptionsEditable: true,
  wogOptions,
  ...extra,
})
