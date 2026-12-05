import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act } from 'react'
import {
  disposeMaterialRoot,
  renderMarkup,
  syncMaterialFields,
} from '../../src/ui/runtime.mjs'

let originalStyleIterator

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  originalStyleIterator = CSSStyleDeclaration.prototype[Symbol.iterator]
  if (!originalStyleIterator) {
    CSSStyleDeclaration.prototype[Symbol.iterator] = function* iterateStyles() {
      for (let index = 0; index < this.length; index++) {
        yield this[index]
      }
    }
  }
})

afterEach(() => {
  delete globalThis.IS_REACT_ACT_ENVIRONMENT
  if (originalStyleIterator === undefined) {
    delete CSSStyleDeclaration.prototype[Symbol.iterator]
  } else {
    CSSStyleDeclaration.prototype[Symbol.iterator] = originalStyleIterator
  }
  for (const element of [...document.body.children]) {
    disposeMaterialRoot(element, false)
    element.remove()
  }
  vi.restoreAllMocks()
})

it('renders native containers, data widgets, forms, tables and controls through renderMarkup', () => {
  const template = document.createElement('template')
  renderMarkup(template, '<span>raw</span>')
  expect(template.innerHTML).toBe('<span>raw</span>')

  const select = document.createElement('select')
  renderMarkup(select, '<option value="a">A</option>')
  expect(select.options).toHaveLength(1)

  const host = document.createElement('div')
  host.className = 'game-menu-body'
  host.dataset.view = 'settings'
  document.body.append(host)

  renderMarkup(
    host,
    `<!-- comment -->
    <header><h1>Title</h1><h2>Sub</h2><h3>Minor</h3></header>
    <article><p style="--accent:gold;font-size:14px">Copy</p></article>
    <div class="ui-form-stack"><div class="map-movement-settings">
      <a href="#top">Link</a><br><hr><img src="/a.png" alt="">
      <span data-ui-rating data-value="3" data-max="5"></span>
      <span data-ui-chip>Tag</span>
      <div data-ui-radio-group>
        <label for="opt1"><input id="opt1" type="radio" name="grp" value="1" checked>One</label>
        <label><input type="checkbox" value="2" disabled>Two</label>
      </div>
      <input type="checkbox" data-standalone="1">
      <input type="text" value="abc" readonly maxlength="10" tabindex="0">
      <textarea>note</textarea>
      <input type="range" min="0" max="10" step="2" value="4" aria-label="Vol">
      <input type="range" min="5" max="5" step="any" value="5" title="Empty">
      <progress value="25" max="100"></progress>
      <progress></progress>
      <select><option value="x">X</option><option value="y" selected>Y</option></select>
      <table><thead><tr><th colspan="2">H</th></tr></thead><tbody><tr><td rowspan="1">D</td></tr></tbody></table>
    </div></div>
    <footer>
      <button type="button" class="primary">Go</button>
      <button type="button" data-ui-variant="filled">Fill</button>
      <button type="button" aria-label="Close">✕</button>
      <button type="button" data-exchange-slot="0" aria-label="Slot">S</button>
    </footer>`,
  )

  const textInput = host.querySelector('input[data-mui-field="text"]')
  expect(textInput.value).toBe('abc')
  textInput.disabled = true
  syncMaterialFields(host)

  const choice = host.querySelector('input[type="radio"]')
  choice.click()
  choice.checked = false
  syncMaterialFields(host)

  const range = host.querySelector('input[data-mui-field="range"]')
  range.value = '8'
  syncMaterialFields(host)
  syncMaterialFields(host)

  const progress = host.querySelector('[role="progressbar"]')
  act(() => {
    progress.value = 60
  })
  expect(progress.value).toBe(60)

  const primaryButton = host.querySelector('button.primary')
  primaryButton.className = 'primary extra-flag MuiButton-root css-123'
  primaryButton.className = 'primary extra-flag'
  expect(primaryButton.className).toContain('extra-flag')
  primaryButton.disabled = true
})

it('renders tabs, split buttons, steppers, accordions and handles stable updates and disposal', async () => {
  const host = document.createElement('div')
  document.body.append(host)

  renderMarkup(
    host,
    `<div data-ui-tabs data-ui-tabs-vertical>
      <button type="button" class="ui-button" aria-pressed="true">First</button>
      <button type="button" class="ui-button">Second</button>
    </div>
    <div data-ui-tabs data-ui-tabs-landscape>
      <button type="button">Only</button>
    </div>
    <div data-ui-split-button data-menu-label="Pick">
      <button type="button">Confirm</button>
      <select><option value="one">One</option><option value="two" selected>Two</option></select>
    </div>
    <div data-ui-split-button></div>
    <ol data-ui-stepper>
      <li data-built><button type="button">Step 1</button></li>
      <li aria-current="step">Step 2</li>
    </ol>
    <details open><summary>More</summary><p>Body</p></details>`,
    { stable: true },
  )

  const tabs = host.querySelectorAll('[data-mui-component="Tab"]')
  tabs[1].click()

  const toggle = host.querySelector('.ui-split-button__toggle')
  act(() => {
    toggle.click()
  })
  const openMenu = document.querySelector('[role="menu"]')
  act(() => {
    openMenu.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )
  })
  act(() => {
    toggle.click()
  })
  const menuItem = document.querySelector('[role="menuitem"]')
  const hiddenSelect = host.querySelector('input[type="hidden"]')
  const changeSpy = vi.fn()
  hiddenSelect.addEventListener('change', changeSpy)
  act(() => {
    menuItem.click()
  })
  expect(changeSpy).toHaveBeenCalledOnce()

  const accordion = host.querySelector('[data-ui-accordion]')
  const toggleSpy = vi.fn()
  accordion.addEventListener('toggle', toggleSpy)
  expect(accordion.open).toBe(true)
  accordion.open = true
  accordion.open = false
  expect(accordion.open).toBe(false)
  expect(toggleSpy).toHaveBeenCalledOnce()
  host.querySelector('[data-ui-accordion-summary]').click()
  expect(accordion.open).toBe(true)

  const buttonHost = document.createElement('div')
  host.append(buttonHost)
  renderMarkup(
    buttonHost,
    '<button type="button" class="alpha">Click</button>',
    { stable: true },
  )
  const button = buttonHost.querySelector('button')
  button.className = 'alpha extra'
  renderMarkup(
    buttonHost,
    '<button type="button" class="beta" disabled>Click</button>',
    { stable: true },
  )
  expect(buttonHost.querySelector('button').disabled).toBe(true)

  const siblingHost = document.createElement('div')
  document.body.append(siblingHost)
  siblingHost.append(buttonHost.querySelector('button'))
  renderMarkup(siblingHost, '<span>Moved</span>', { stable: true })

  disposeMaterialRoot(host, true)
  host.remove()
  await Promise.resolve()
})

it('retains the focused tab while native state changes the selected tab or action', () => {
  const host = document.createElement('div')
  document.body.append(host)
  const applyNativeChoice = (choice) => {
    renderMarkup(
      host,
      `<div data-ui-tabs>
        <button type="button" data-action="army" aria-pressed="${choice === 'army'}">Army</button>
        <button type="button" data-action="items" aria-pressed="${choice === 'items'}">Items</button>
      </div>
      <div data-ui-split-button data-menu-label="Pick">
        <button type="button" data-confirm>Confirm</button>
        <select id="native-choice">
          <option value="army" ${choice === 'army' ? 'selected' : ''}>Army</option>
          <option value="items" ${choice === 'items' ? 'selected' : ''}>Items</option>
        </select>
      </div>`,
      { stable: true },
    )
  }
  applyNativeChoice('army')
  const army = host.querySelector('[data-action="army"]')
  const items = host.querySelector('[data-action="items"]')
  const hiddenValue = host.querySelector('#native-choice')
  const chosen = vi.fn()
  const confirmed = vi.fn()
  hiddenValue.addEventListener('change', () => chosen(hiddenValue.value))
  host
    .querySelector('[data-confirm]')
    .addEventListener('click', () => confirmed(hiddenValue.value))
  expect(army.getAttribute('aria-selected')).toBe('true')

  army.focus()
  applyNativeChoice('items')
  expect(host.querySelector('[data-action="army"]')).toBe(army)
  expect(document.activeElement).toBe(army)
  expect(items.getAttribute('aria-selected')).toBe('true')
  expect(hiddenValue.value).toBe('items')
  expect(chosen).not.toHaveBeenCalled()
  host.querySelector('[data-confirm]').click()
  expect(confirmed).toHaveBeenCalledExactlyOnceWith('items')

  act(() => host.querySelector('.ui-split-button__toggle').click())
  const menuItems = document.querySelectorAll('[role="menuitem"]')
  expect(menuItems[1].classList.contains('Mui-selected')).toBe(true)
  act(() => menuItems[0].click())
  expect(chosen).toHaveBeenCalledExactlyOnceWith('army')
  expect(hiddenValue.value).toBe('army')
})
