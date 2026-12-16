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
} from './creature-presentation-fixtures.mjs'

const doubles = vi.hoisted(() => {
  globalThis.Image = class QuietImage {
    decode() {
      return Promise.resolve()
    }
  }
  return { hall: null, dialog: vi.fn() }
})
vi.mock('../../web/recruitment-families.mjs', () => ({
  createRecruitmentHall: () => doubles.hall,
}))
vi.mock('../../web/creature-portraits.mjs', () => ({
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
const recruitState = (unit, extra = {}) => ({
  mode: 'recruit',
  recruitUnit: unit,
  previewUnits: [
    halberdier,
    { ...pikeman, upgradeRank: 1, preview: { x: 10, y: 20, w: 30, h: 40 } },
  ],
  ...extra,
})

it('builds the recruitment screen with sorted variants and updates it in place', () => {
  const view = mount()
  view.presentation.update(recruitState(pikeman))
  expect(view.panel.classList.contains('recruitment-view')).toBe(true)
  expect(
    [...view.panel.querySelectorAll('[data-variant]')].map(
      (button) => button.dataset.variant,
    ),
  ).toEqual(['1', '0'])
  expect(
    view.panel.querySelector('[data-variant="1"] .variant-rank').textContent,
  ).toBe('I')
  expect(
    view.panel.querySelector('[data-variant="1"]').getAttribute('aria-pressed'),
  ).toBe('true')
  expect(view.panel.querySelector('.recruit-stock strong').textContent).toBe(
    '12',
  )
  expect(view.panel.querySelector('.featured-price').textContent).toMatch(
    /Cost per creature60/,
  )
  expect(view.root.querySelector('.mobile-nav').parentElement).toBe(view.panel)
  view.click('[data-variant="1"]')
  expect(view.pointer).toHaveBeenCalledWith({ x: 25, y: 40 }, 1)
  view.click('[data-variant="0"]')
  expect(view.pointer).toHaveBeenCalledOnce()
  const canvas = view.panel.querySelector('[data-preview-creature]')
  view.presentation.update(
    recruitState({
      ...halberdier,
      count: 3,
      nativeFlags: { flying: true },
      shooter: true,
      description: 'Tall',
    }),
  )
  expect(view.panel.querySelector('[data-preview-creature]')).toBe(canvas)
  expect(canvas.dataset.previewCreature).toBe('2')
  expect(view.panel.querySelector('.creature-view-head h2').textContent).toBe(
    'Halberdier',
  )
  expect(view.panel.querySelector('.recruit-traits').textContent).toBe(
    'FlyingRanged',
  )
  expect(view.panel.querySelector('.recruit-stock strong').textContent).toBe(
    '3',
  )
  expect(
    view.panel.querySelector('[data-variant="0"]').getAttribute('aria-pressed'),
  ).toBe('true')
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
  expect(view.panel.querySelector('.recruit-traits').textContent).toBe('Ground')
  view.presentation.update({ mode: 'creature', creatureUnit: pikeman })
  expect(view.root.querySelector('.mobile-nav').parentElement).toBe(view.root)
})

it('shows a single recruit without a variant chooser, in French', () => {
  localeSession.language = 'fr'
  const view = mount()
  view.presentation.update({
    mode: 'recruit',
    recruitUnit: { ...pikeman, nativeFlags: { flying: true }, shooter: true },
  })
  expect(view.panel.querySelector('.recruit-variants')).toBeNull()
  expect(view.panel.querySelector('.creature-facts h3')).toBeNull()
  expect(view.panel.querySelector('.recruit-traits').textContent).toBe(
    'VolanteTir à distance',
  )
  expect(view.panel.querySelector('.recruit-stock span').textContent).toBe(
    'Stock',
  )
  expect(view.panel.querySelector('.featured-price').textContent).toMatch(
    /Coût par créature/,
  )
  view.presentation.update({
    mode: 'recruit',
    recruitUnit: { ...pikeman, id: 11, nativeFlags: { flying: false } },
  })
  expect(view.panel.querySelector('.recruit-traits').textContent).toBe('Au sol')
  view.presentation.update({
    mode: 'recruit',
    recruitUnit: undefined,
    previewUnits: [
      { id: 3, name: 'Seven', upgradeRank: 7 },
      { id: 4, name: 'One', upgradeRank: 1 },
    ],
  })
  expect(
    view.panel.querySelector('[data-variant="0"] .variant-rank').textContent,
  ).toBe('7')
  expect(view.panel.querySelector('.recruit-stock strong').textContent).toBe(
    '0',
  )
  const stray = document.createElement('button')
  stray.dataset.presentationClose = ''
  view.panel.append(stray)
  stray.click()
  expect(view.command).toHaveBeenLastCalledWith(33)
})

it('keeps native option order and omits the badge when a variant has no rank', () => {
  const view = mount()
  view.presentation.update(
    recruitState(pikeman, {
      previewUnits: [
        halberdier,
        { ...pikeman, preview: { x: 10, y: 20, w: 30, h: 40 } },
      ],
    }),
  )

  const choices = [...view.panel.querySelectorAll('[data-variant]')]
  expect(choices.map((choice) => choice.dataset.variant)).toEqual(['0', '1'])
  expect(choices[1].querySelector('.variant-rank')).toBeNull()
  expect(choices[1].getAttribute('aria-pressed')).toBe('true')

  view.click('[data-variant="1"]')
  expect(view.pointer).toHaveBeenCalledExactlyOnceWith({ x: 25, y: 40 }, 1)
})

it('runs the fort gallery commands and remembers its scroll', () => {
  const view = mount()
  doubles.hall.canvases = [document.createElement('canvas')]
  view.presentation.update({ mode: 'fort', turn: false })
  expect(view.panel.querySelector('h2').textContent).toBe('Recruitment hall')
  expect(view.panel.querySelector('[data-recruit-all]').disabled).toBe(true)
  expect(
    view.panel
      .querySelector('[data-recruit-all]')
      .classList.contains('primary'),
  ).toBe(true)
  expect(doubles.hall.update).toHaveBeenCalledOnce()
  view.presentation.update({ mode: 'fort', turn: true })
  const recruitAll = vi.fn()
  view.root.addEventListener('goonk-recruit-all', recruitAll)
  view.click('[data-recruit-all]')
  expect(recruitAll).toHaveBeenCalledOnce()
  const extra = document.createElement('button')
  extra.dataset.typeInfo = '7'
  view.panel.append(extra)
  extra.click()
  expect(view.command).toHaveBeenLastCalledWith(42, 7)
  expect(doubles.hall.rememberScroll).toHaveBeenCalledOnce()
  const layout = document.createElement('div')
  layout.className = 'hall-layout'
  view.panel.append(layout)
  localeSession.language = 'fr'
  view.presentation.update({ mode: 'fort', turn: true })
  expect(view.panel.querySelector('h2').textContent).toBe(
    'Salle de recrutement',
  )
  expect(view.panel.querySelector('[data-recruit-all]').textContent).toBe(
    'Tout recruter',
  )
  expect(doubles.hall.rememberScroll).toHaveBeenCalledTimes(2)
  expect(view.presentation.focusHallUnit).toBe(doubles.hall.focusUnit)
  view.presentation.update({ mode: 'creature', creatureUnit: pikeman })
  const info = document.createElement('button')
  info.dataset.typeInfo = '8'
  view.panel.append(info)
  info.click()
  expect(view.command).toHaveBeenLastCalledWith(42, 8)
  expect(doubles.hall.rememberScroll).toHaveBeenCalledTimes(2)
  const disabled = document.createElement('button')
  disabled.disabled = true
  disabled.dataset.typeInfo = '1'
  view.panel.append(disabled)
  disabled.click()
  view.panel.querySelector('h2').click()
  expect(view.command).toHaveBeenCalledTimes(2)
})
