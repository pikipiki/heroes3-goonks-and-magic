import { mountMaterialFixture } from './native-material-fixtures.mts'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act } from 'react'
import { screen, waitFor, within } from 'storybook/test'
import {
  disposeMaterialRoot,
  syncMaterialFields,
} from '../../src/providers/material/runtime.mjs'
import { reactPlayer } from './react-player-fixtures.mjs'

let originalStyleIterator
const user = reactPlayer()

const menuClosed = () =>
  waitFor(() => expect(screen.queryByRole('menu')).toBeNull())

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

it('renders native containers, data widgets, forms, tables and controls through mountMaterialFixture', async () => {
  const template = document.createElement('template')

  mountMaterialFixture(template, '<span>raw</span>')

  expect(template.innerHTML).toBe('<span>raw</span>')

  const select = document.createElement('select')

  mountMaterialFixture(select, '<option value="a">A</option>')

  expect(select.options).toHaveLength(1)

  const host = document.createElement('div')

  document.body.append(host)

  mountMaterialFixture(
    host,
    `<!-- comment -->
    <header><h1>Title</h1><h2>Sub</h2><h3>Minor</h3></header>
    <article><p style="--accent:gold;font-size:14px">Copy</p></article>
    <div class="ui-form-stack"><div>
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

  const textInput = within(host).getByDisplayValue('abc')

  expect(textInput.value).toBe('abc')

  textInput.disabled = true
  syncMaterialFields(host)

  const choice = within(host).getByRole('radio', { name: 'One' })

  await user.click(choice)
  choice.checked = false
  syncMaterialFields(host)

  const range = within(host).getByRole('slider', { name: 'Vol' })

  range.value = '8'
  act(() => {
    syncMaterialFields(host)
    syncMaterialFields(host)
  })

  expect(range.value).toBe('8')

  const [progress] = within(host).getAllByRole('progressbar')

  act(() => {
    progress.value = 60
  })

  expect(progress.value).toBe(60)

  const primaryButton = within(host).getByRole('button', { name: 'Go' })

  primaryButton.className = 'primary extra-flag MuiButton-root css-123'
  primaryButton.className = 'primary extra-flag'

  expect(primaryButton.className).toContain('extra-flag')

  primaryButton.disabled = true
})

it('renders tabs, split buttons, steppers, accordions and handles stable updates and disposal', async () => {
  const host = document.createElement('div')

  document.body.append(host)

  mountMaterialFixture(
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

  const second = within(host).getByRole('tab', { name: 'Second' })

  await user.click(second)

  expect(second.getAttribute('aria-selected')).toBe('true')

  const toggle = within(host).getByRole('button', { name: 'Pick' })

  await user.click(toggle)

  expect(screen.getByRole('menu')).toBeTruthy()

  await user.keyboard('{Escape}')
  await menuClosed()
  await user.click(toggle)

  const changeSpy = vi.fn()

  host.addEventListener('change', ({ target }) => changeSpy(target.value))
  await user.click(screen.getByRole('menuitem', { name: 'One' }))

  expect(changeSpy).toHaveBeenCalledExactlyOnceWith('one')

  await menuClosed()

  const summary = within(host).getByRole('button', { name: 'More' })
  const accordion = summary.closest('[data-ui-accordion]')
  const toggleSpy = vi.fn()

  accordion.addEventListener('toggle', toggleSpy)

  expect(accordion.open).toBe(true)

  accordion.open = true
  accordion.open = false

  expect(accordion.open).toBe(false)
  expect(toggleSpy).toHaveBeenCalledOnce()

  await user.click(summary)

  expect(accordion.open).toBe(true)

  const buttonHost = document.createElement('div')

  host.append(buttonHost)
  mountMaterialFixture(
    buttonHost,
    '<button type="button" class="alpha">Click</button>',
    { stable: true },
  )

  const nestedButton = () => within(buttonHost).getByRole('button')

  const button = nestedButton()

  button.className = 'alpha extra'
  mountMaterialFixture(
    buttonHost,
    '<button type="button" class="beta" disabled>Click</button>',
    { stable: true },
  )

  expect(nestedButton()).toBe(button)
  expect(button.disabled).toBe(true)

  const siblingHost = document.createElement('div')

  document.body.append(siblingHost)
  siblingHost.append(button)
  mountMaterialFixture(siblingHost, '<span>Moved</span>', { stable: true })

  disposeMaterialRoot(host, true)
  host.remove()
  await Promise.resolve()
})

it('retains the focused tab while native state changes the selected tab or action', async () => {
  const host = document.createElement('form')

  document.body.append(host)

  const applyNativeChoice = (choice) => {
    mountMaterialFixture(
      host,
      `<div data-ui-tabs>
        <button type="button" data-action="army" aria-pressed="${choice === 'army'}">Army</button>
        <button type="button" data-action="items" aria-pressed="${choice === 'items'}">Items</button>
      </div>
      <div data-ui-split-button data-menu-label="Pick">
        <button type="button" data-confirm>Confirm</button>
        <select id="native-choice" name="choice">
          <option value="army" ${choice === 'army' ? 'selected' : ''}>Army</option>
          <option value="items" ${choice === 'items' ? 'selected' : ''}>Items</option>
        </select>
      </div>`,
      { stable: true },
    )
  }

  applyNativeChoice('army')

  const army = within(host).getByRole('tab', { name: 'Army' })
  const items = within(host).getByRole('tab', { name: 'Items' })
  const confirm = within(host).getByRole('button', { name: 'Confirm' })

  const currentValue = () => new FormData(host).get('choice')

  const chosen = vi.fn()
  const confirmed = vi.fn()

  host.addEventListener('change', () => chosen(currentValue()))
  confirm.addEventListener('click', () => confirmed(currentValue()))

  expect(army.getAttribute('aria-selected')).toBe('true')

  await user.tab()

  expect(document.activeElement).toBe(army)

  applyNativeChoice('items')

  expect(within(host).getByRole('tab', { name: 'Army' })).toBe(army)
  expect(document.activeElement).toBe(army)
  expect(items.getAttribute('aria-selected')).toBe('true')
  expect(currentValue()).toBe('items')
  expect(chosen).not.toHaveBeenCalled()

  await user.click(confirm)

  expect(confirmed).toHaveBeenCalledExactlyOnceWith('items')

  await user.click(within(host).getByRole('button', { name: 'Pick' }))

  const [first, second] = screen.getAllByRole('menuitem')

  expect(second.classList.contains('Mui-selected')).toBe(true)

  await user.click(first)

  expect(chosen).toHaveBeenCalledExactlyOnceWith('army')
  expect(currentValue()).toBe('army')
})
