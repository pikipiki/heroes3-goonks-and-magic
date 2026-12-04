import { afterEach, expect, it } from 'vitest'
import {
  applyScreenComponents,
  installScreenComponents,
} from '../../web/ui/screen.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

function mount(className, markup, kind) {
  const app = document.createElement('div')
  app.id = 'mobile-app'
  const root = document.createElement('section')
  root.className = className
  if (kind) root.dataset.kind = kind
  root.innerHTML = markup
  app.append(root)
  document.body.append(app)
  applyScreenComponents(root)
  return root
}

it('ignores the synthetic close while its native exit is disabled or gone', () => {
  const lobby = mount(
    'mobile-menu',
    '<div class="wrap"><div class="lobby-intro"><h2>Setup</h2></div></div><div class="lobby-footer"><button data-ui="back">Back</button></div>',
    'lobby',
  )
  const clicks = []
  const exit = lobby.querySelector('[data-ui=back]')
  exit.addEventListener('click', () => clicks.push('back'))
  exit.disabled = true
  const close = lobby.querySelector('[data-ui-header-close]')
  close.click()
  exit.remove()
  close.click()
  expect(clicks).toEqual([])
})

it('keeps a relabelled header return as the single close', () => {
  const login = mount(
    'online-login',
    '<form><header><h2>Login</h2><button data-close>Back</button></header><button type="submit">Go</button></form>',
  )
  const close = login.querySelector('[data-close]')
  expect(close.dataset.uiHeaderClose).toBe('true')
  close.textContent = 'Back'
  applyScreenComponents(login)
  expect(close.textContent).toBe('✕')
  expect(close.parentElement.tagName).toBe('HEADER')
})

it('leaves already hidden returns and docked statuses in place on repeat', () => {
  const sheet = mount(
    'mobile-sheet',
    '<header class="sheet-head"><h2>Recruit</h2><button data-ui="close-sheet">✕</button></header><div class="wrap"><div class="recruit-batch-actions"><button data-ui="sheet-back">Back</button><span data-ui-close-only></span></div></div>',
  )
  applyScreenComponents(sheet)
  expect(sheet.querySelector('[data-ui=sheet-back]').hidden).toBe(true)
  const tavern = mount(
    'mobile-tavern',
    '<header class="tavern-header"><h2>Tavern</h2><button data-tavern-close>✕</button></header><div class="tavern-heroes"></div><p class="tavern-status">Status</p><div class="tavern-extras"></div>',
  )
  const status = tavern.querySelector('.tavern-status')
  const dock = status.parentElement
  applyScreenComponents(tavern)
  expect(status.parentElement).toBe(dock)
  expect(dock.firstElementChild).toBe(status)
})
