import { userEvent, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  canvasContext,
  hallDouble,
  halberdier,
  mountPresentation,
  pikeman,
  useStyleIterator,
} from './creature-presentation-fixtures.mts'

const doubles = vi.hoisted(() => {
  globalThis.Image = class QuietImage {
    decode() {
      return Promise.resolve()
    }
  }

  return { hall: null, dialog: vi.fn() }
})

vi.mock('../../web/recruitment-hall.mjs', () => ({
  createRecruitmentHall: () => doubles.hall,
}))
vi.mock('../../web/creature-portraits.mjs', async (original) => ({
  ...(await original()),
  creaturePortrait: (unit) => `<i data-id="${unit.id}"></i>`,
}))
vi.mock('../../web/creature-advice-dialog.mjs', async (original) => ({
  ...(await original()),
  openCreatureAdviceDialog: doubles.dialog,
}))

const { createCreaturePresentation } =
  await import('../../web/creature-presentation.mjs')

useStyleIterator()
beforeEach(() => {
  canvasContext()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const mount = () => {
  doubles.hall = hallDouble()

  return mountPresentation(createCreaturePresentation)
}

const button = (view, name) =>
  within(view.panel).queryByRole('button', { name })

const press = (view, name) =>
  userEvent.click(within(view.panel).getByRole('button', { name }))

const title = (view) =>
  within(view.panel).getByRole('heading', { level: 2 }).textContent

const pressed = (view, name) => button(view, name).getAttribute('aria-pressed')

const follows = (view, label) =>
  within(view.panel).getByText(label).nextElementSibling.textContent

const variants = (view) =>
  within(view.panel)
    .getAllByRole('button')
    .filter((control) => control.dataset.variant !== undefined)

const recruitState = (unit, extra = {}) => ({
  mode: 'recruit',
  recruitUnit: unit,
  previewUnits: [
    halberdier,
    { ...pikeman, upgradeRank: 1, preview: { x: 10, y: 20, w: 30, h: 40 } },
  ],
  ...extra,
})

it('builds the recruitment screen with sorted variants and updates it in place', async () => {
  const view = mount()
  const initialUnit = { ...pikeman, abilities: ['Strikes {twice}'] }

  view.presentation.update(recruitState(initialUnit))

  expect(within(view.panel).getByText('twice')).toBeTruthy()
  expect(view.panel.classList.contains('recruitment-view')).toBe(true)
  expect(variants(view).map((control) => control.dataset.variant)).toEqual([
    '1',
    '0',
  ])

  const pikemanName = /^Pikeman A\s*Pikeman <A>/u

  expect(within(button(view, pikemanName)).getByText('I')).toBeTruthy()
  expect(pressed(view, pikemanName)).toBe('true')
  expect(follows(view, 'Available')).toBe('12')
  expect(
    within(view.panel).getByText('Cost per creature').parentElement.textContent,
  ).toMatch(/Cost per creature60/)

  const navigation = within(view.root).getByRole('navigation')

  expect(navigation.parentElement).toBe(view.panel)

  await press(view, pikemanName)

  expect(view.pointer).toHaveBeenCalledWith({ x: 25, y: 40 }, 1)

  await press(view, /^Halberdier/u)

  expect(view.pointer).toHaveBeenCalledOnce()

  const canvas = within(view.panel).getByLabelText(/^Animated/u)

  view.presentation.update(
    recruitState({
      ...halberdier,
      count: 3,
      nativeFlags: { flying: true },
      shooter: true,
      description: 'Tall',
    }),
  )

  expect(within(view.panel).getByLabelText(/^Animated/u)).toBe(canvas)
  expect(canvas.dataset.previewCreature).toBe('2')
  expect(title(view)).toBe('Halberdier')
  expect(within(view.panel).getByText('Flying').parentElement.textContent).toBe(
    'FlyingRanged',
  )
  expect(follows(view, 'Available')).toBe('3')
  expect(pressed(view, /^Halberdier/u)).toBe('true')

  view.presentation.update(
    recruitState({
      ...halberdier,
      count: 3,
      nativeFlags: { flying: true },
      shooter: true,
      description: 'Tall',
    }),
  )
  view.presentation.update(
    recruitState({ ...halberdier, nativeFlags: { flying: false } }),
  )

  expect(within(view.panel).getByText('Ground').parentElement.textContent).toBe(
    'Ground',
  )

  view.presentation.update({ mode: 'creature', creatureUnit: pikeman })

  expect(navigation.parentElement).toBe(view.root)
})

it('shows a single recruit without a variant chooser, in French', async () => {
  localeSession.language = 'fr'

  const view = mount()

  view.presentation.update({
    mode: 'recruit',
    recruitUnit: {
      ...pikeman,
      nativeFlags: { flying: true },
      shooter: true,
      abilities: ['Ignore les {obstacles} pendant le déplacement.'],
    },
  })

  expect(variants(view)).toEqual([])
  expect(within(view.panel).queryAllByRole('heading', { level: 3 })).toEqual([])
  expect(
    within(view.panel).getByText('Volante').parentElement.textContent,
  ).toBe('VolanteTir à distance')
  expect(within(view.panel).getByRole('listitem').textContent).toBe(
    'Ignore les obstacles pendant le déplacement.',
  )
  expect(within(view.panel).getByText('obstacles').tagName).toBe('STRONG')
  expect(follows(view, 'Stock')).toBe('12')
  expect(within(view.panel).getByText('Coût par créature')).toBeTruthy()

  view.presentation.update({
    mode: 'recruit',
    recruitUnit: { ...pikeman, id: 11, nativeFlags: { flying: false } },
  })

  expect(within(view.panel).getByText('Au sol').parentElement.textContent).toBe(
    'Au sol',
  )

  view.presentation.update({
    mode: 'recruit',
    recruitUnit: undefined,
    previewUnits: [
      { id: 3, name: 'Seven', upgradeRank: 7 },
      { id: 4, name: 'One', upgradeRank: 1 },
    ],
  })

  expect(within(button(view, /^Seven/u)).getByText('7')).toBeTruthy()
  expect(follows(view, 'Stock')).toBe('0')

  const stray = document.createElement('button')

  stray.dataset.presentationClose = ''
  view.panel.append(stray)
  await userEvent.click(stray)

  expect(view.command).toHaveBeenLastCalledWith(33)
})

it('keeps native option order and omits the badge when a variant has no rank', async () => {
  const view = mount()

  view.presentation.update(
    recruitState(pikeman, {
      previewUnits: [
        halberdier,
        { ...pikeman, preview: { x: 10, y: 20, w: 30, h: 40 } },
      ],
    }),
  )

  const choices = variants(view)

  expect(choices.map((choice) => choice.dataset.variant)).toEqual(['0', '1'])
  expect(choices[1].textContent).toBe('Pikeman <A>')
  expect(choices[1].getAttribute('aria-pressed')).toBe('true')

  await press(view, /^Pikeman A\s*Pikeman <A>/u)

  expect(view.pointer).toHaveBeenCalledExactlyOnceWith({ x: 25, y: 40 }, 1)
})

it('uses the fallback portrait label when the engine omits a variant name', () => {
  const view = mount()

  view.presentation.update(
    recruitState(pikeman, {
      previewUnits: [{ ...halberdier, name: undefined }, pikeman],
    }),
  )

  expect(within(view.panel).getByRole('img', { name: 'Creature' })).toBeTruthy()
})

it('hands the recruitment hall over and opens the sheet of a creature', async () => {
  const view = mount()
  const fort = { mode: 'fort', turn: true }

  view.presentation.update(fort)

  expect(view.panel.isConnected).toBe(false)
  expect(view.root.dataset.creatureView).toBe('fort')
  expect(doubles.hall.update).toHaveBeenLastCalledWith(fort)
  expect(view.presentation.focusHallUnit).toBe(doubles.hall.focusUnit)

  view.presentation.update({ mode: 'creature', creatureUnit: pikeman })

  expect(view.panel.isConnected).toBe(true)
  expect(view.root.dataset.creatureView).toBe('creature')

  const details = document.createElement('button')

  details.dataset.typeInfo = '8'
  view.panel.append(details)
  await userEvent.click(details)

  expect(view.command).toHaveBeenLastCalledWith(42, 8)

  const disabled = document.createElement('button')

  disabled.disabled = true
  disabled.dataset.typeInfo = '1'
  view.panel.append(disabled)
  disabled.click()
  await userEvent.click(within(view.panel).getByRole('heading', { level: 2 }))

  expect(view.command).toHaveBeenCalledOnce()
})
