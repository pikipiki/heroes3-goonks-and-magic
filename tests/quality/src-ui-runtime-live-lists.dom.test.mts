import { mountMaterialFixture } from './native-material-fixtures.mts'
import { screen, userEvent, waitFor, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  createMaterialElement,
  disposeMaterialRoot,
  renderMaterialSelect,
} from '../../src/providers/material/runtime.mjs'

let errors: string[]
let host: HTMLDivElement

beforeEach(() => {
  errors = []
  vi.spyOn(console, 'error').mockImplementation((...values) => {
    errors.push(values.join(' '))
  })
  window.addEventListener('error', recordError)
  host = document.createElement('div')
  document.body.append(host)
})

afterEach(() => {
  window.removeEventListener('error', recordError)
  disposeMaterialRoot(host, false)
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

function recordError(event: ErrorEvent): void {
  event.preventDefault()
  errors.push(event.message)
}

const show = (markup: string) =>
  mountMaterialFixture(host, markup, { stable: true })

const texts = (role: string) =>
  screen.queryAllByRole(role).map((row) => row.textContent)

const row = ([band, name]: [string, string]) =>
  `<li data-band="${band}">${name}</li>`

const list = (rows: [string, string][]) => `<ul>${rows.map(row).join('')}</ul>`

const updates: Record<string, [string, string][]> = {
  'a shared first attribute': [
    ['high', 'Gem'],
    ['high', 'Solmyr'],
    ['low', 'Orrin'],
  ],
  'a row that joins another group': [
    ['high', 'Gem'],
    ['low', 'Solmyr'],
    ['low', 'Orrin'],
  ],
  'a new order': [
    ['low', 'Orrin'],
    ['high', 'Solmyr'],
    ['high', 'Gem'],
  ],
  'a removed row': [
    ['high', 'Solmyr'],
    ['low', 'Orrin'],
  ],
  'an added row': [
    ['high', 'Adela'],
    ['high', 'Gem'],
    ['high', 'Solmyr'],
    ['low', 'Orrin'],
  ],
  'an empty list': [],
}

it.each(Object.entries(updates))(
  'keeps every row once through %s',
  (update, next) => {
    for (const before of Object.values(updates)) {
      show(list(before))

      expect(texts('listitem')).toEqual(before.map(([, name]) => name))

      show(list(next))

      expect(texts('listitem')).toEqual(next.map(([, name]) => name))
    }

    expect(errors).toEqual([])
  },
)

it('keeps the element of a row with its own identifier', () => {
  const rows = (names: string[]) =>
    `<ul>${names.map((name) => `<li data-hero="${name}">${name}</li>`).join('')}</ul>`

  show(rows(['Gem', 'Solmyr']))

  const solmyr = screen.getByText('Solmyr')

  show(rows(['Solmyr', 'Gem']))

  expect(texts('listitem')).toEqual(['Solmyr', 'Gem'])
  expect(screen.getByText('Solmyr')).toBe(solmyr)
})

it('keeps two controls that share an identifier', () => {
  const controls = (names: string[]) =>
    names.map((name) => `<button id="same">${name}</button>`).join('')

  show(controls(['Save', 'Load', 'Leave']))
  show(controls(['Load', 'Leave']))

  expect(texts('button')).toEqual(['Load', 'Leave'])
  expect(errors).toEqual([])
})

it('disables a pressed button after its label was replaced', async () => {
  const button = createMaterialElement('button')

  if (!(button instanceof HTMLButtonElement)) {
    throw new Error('Missing recruit button')
  }

  button.textContent = 'Recruit 1'
  host.append(button)
  await userEvent.pointer({ keys: '[MouseLeft>]', target: button })
  await waitFor(() => expect(button.children.length).toBeGreaterThan(0))
  button.textContent = 'Recruiting…'
  button.disabled = true
  button.className = 'primary'

  const control = within(host).getByRole<HTMLButtonElement>('button', {
    name: 'Recruiting…',
  })

  expect(control).toBe(button)
  expect(control.disabled).toBe(true)
  expect(control.classList.contains('Mui-disabled')).toBe(true)

  button.disabled = false
  button.className = 'primary ready'

  expect(control.disabled).toBe(false)
  expect(control.classList.contains('Mui-disabled')).toBe(false)
  expect(errors).toEqual([])
})

it('updates a label that the game replaced in the page', () => {
  show('<button data-start>Start<b> now</b></button><p>Ready</p>')
  screen.getByRole('button').textContent = 'Loading'
  screen.getByText('Ready').replaceChildren(document.createElement('i'), 'Wait')
  show('<button data-start>Start<b> now</b></button><p>Ready</p>')

  expect(texts('button')).toEqual(['Start now'])
  expect(screen.getByText('Ready')).toBeTruthy()

  screen.getByRole('button').textContent = 'Loading'
  show('<button data-start>Continue</button><p>Ready</p>')

  expect(texts('button')).toEqual(['Continue'])
  expect(errors).toEqual([])
})

it('leaves a control where the game moved it', () => {
  show('<button data-start><span>Start</span></button><p>Ready</p>')

  const label = screen.getByText('Start')
  const tray = document.createElement('div')

  document.body.append(tray)
  tray.append(label)
  show('<button data-start><span>Start</span></button><p>Go</p>')

  expect(within(tray).getByText('Start')).toBe(label)
  expect(screen.getByText('Go')).toBeTruthy()
})

it('keeps names literal and choices single in a refreshed selector', async () => {
  const choice = (label: string) => ({ value: '0', label, literal: true })

  const update = (
    options: Parameters<typeof renderMaterialSelect>[1]['options'],
  ) =>
    renderMaterialSelect(host, {
      select: document.createElement('select'),
      label: 'Save',
      value: '0',
      options,
      onChange: () => {},
    })

  update([choice('Castle')])

  const field = screen.getByRole('combobox', { name: 'Save' })

  expect(within(field).getByText('Castle').translate).toBe(false)

  await userEvent.click(field)
  await screen.findByRole('option', { name: 'Castle' })
  update([choice('Castle'), choice('Tower'), { value: '1', label: 'Random' }])
  update([choice('Tower'), choice('Castle')])

  const names = screen.getAllByRole('option').map((row) => row.textContent)

  expect(names).toEqual(['Tower', 'Castle'])
  expect(errors).toEqual([])
})
