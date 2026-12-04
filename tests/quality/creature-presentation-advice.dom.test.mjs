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
  angelArmy,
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

const { createCreaturePresentation, creatureRecruitAdvice } =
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

it('adds, moves and removes the recruitment advice trigger', () => {
  const view = mount()
  const army = angelArmy
  view.presentation.update(recruitState(pikeman, { advisorArmy: army }))
  const trigger = view.panel.querySelector('[data-creature-advice]')
  expect(trigger).not.toBeNull()
  expect(
    view.panel
      .querySelector('.creature-stage')
      .classList.contains('creature-stage--advice'),
  ).toBe(true)
  trigger.click()
  expect(doubles.dialog).toHaveBeenCalledWith(
    expect.objectContaining({
      container: view.root,
      belowTop: true,
      fr: false,
    }),
  )
  view.presentation.update(
    recruitState(pikeman, { advisorArmy: army, recruitAmount: 4 }),
  )
  expect(view.panel.querySelector('[data-creature-advice]')).toBe(trigger)
  view.presentation.update({
    mode: 'creature',
    creatureUnit: pikeman,
    advisorArmy: army,
    advisorCandidateCount: 2,
  })
  expect(view.panel.querySelectorAll('[data-creature-advice]')).toHaveLength(1)
  view.presentation.update({
    mode: 'creature',
    creatureUnit: { ...pikeman, count: 13 },
    advisorArmy: army,
    advisorCandidateCount: 2,
  })
  expect(view.panel.querySelectorAll('[data-creature-advice]')).toHaveLength(1)
  view.presentation.update({
    mode: 'creature',
    creatureUnit: { ...pikeman, count: 14 },
  })
  expect(view.panel.querySelector('[data-creature-advice]')).toBeNull()
  view.presentation.update({ mode: 'fort', turn: true, advisorArmy: army })
  expect(view.panel.querySelector('[data-creature-advice]')).toBeNull()
})

it('renders every recruit trait combination and drops stale advice in place', () => {
  const view = mount()
  const mithril = [{}, {}, {}, {}, {}, {}, {}, { id: 7, name: 'Mithril' }]
  view.presentation.update({
    mode: 'recruit',
    recruitUnit: {
      ...pikeman,
      id: 6,
      nativeFlags: { flying: false },
      shooter: false,
      description: 'Steady',
      cost: [0, 0, 0, 0, 0, 0, 0, 5],
    },
    resourceTypes: mithril,
  })
  expect(view.panel.querySelector('.recruit-description').textContent).toMatch(
    /^GroundSteady/,
  )
  expect(view.panel.querySelector('.featured-price').textContent).toBe(
    'Cost per creatureMithril5',
  )
  view.presentation.update({
    mode: 'recruit',
    recruitUnit: {
      ...pikeman,
      id: 7,
      nativeFlags: { flying: true },
      shooter: true,
    },
  })
  expect(view.panel.querySelector('.recruit-traits').textContent).toBe(
    'FlyingRanged',
  )
  const army = angelArmy
  view.presentation.update(recruitState(pikeman, { advisorArmy: army }))
  const trigger = view.panel.querySelector('[data-creature-advice]')
  view.presentation.update(recruitState(undefined))
  expect(view.panel.querySelector('[data-creature-advice]')).toBeNull()
  expect(
    view.panel
      .querySelector('.creature-stage')
      .classList.contains('creature-stage--advice'),
  ).toBe(false)
  expect(
    view.panel
      .querySelector('[data-preview-creature]')
      .getAttribute('aria-label'),
  ).toBe('Animated ')
  trigger.click()
  expect(doubles.dialog).not.toHaveBeenCalled()
  view.presentation.update({
    mode: 'creature',
    creatureUnit: pikeman,
    previewUnits: [pikeman],
    fortRows: [{ id: 1, built: true }],
  })
  const stray = document.createElement('button')
  stray.dataset.presentationClose = ''
  view.panel.append(stray)
  stray.click()
  expect(view.command).toHaveBeenLastCalledWith(43)
})

it('advises recruits that are not yet in the visiting army', () => {
  const army = angelArmy
  expect(creatureRecruitAdvice(null, pikeman, 'en')).toBeNull()
  expect(
    creatureRecruitAdvice({ mode: 'fort', advisorArmy: army }, pikeman, 'en'),
  ).toBeNull()
  expect(
    creatureRecruitAdvice(
      { mode: 'creature', advisorArmy: army },
      undefined,
      'en',
    ),
  ).toBeNull()
  expect(
    creatureRecruitAdvice(
      { mode: 'creature', advisorArmy: { slots: [{ ...pikeman }] } },
      pikeman,
      'en',
    ),
  ).toBeNull()
  expect(
    creatureRecruitAdvice(
      { mode: 'creature', advisorArmy: {} },
      { ...pikeman, count: 0, growth: 0 },
      'en',
    ),
  ).toBeNull()
  expect(
    creatureRecruitAdvice(
      { mode: 'recruit', advisorArmy: army, recruitAmount: 3 },
      pikeman,
      'en',
    ).candidate.count,
  ).toBe(3)
  expect(
    creatureRecruitAdvice(
      { mode: 'recruit', advisorArmy: army, recruitMaximum: 5 },
      pikeman,
      'en',
    ).candidate.count,
  ).toBe(5)
})

it('sizes the recruit candidate from the screen state', () => {
  const army = angelArmy
  expect(
    creatureRecruitAdvice({ mode: 'recruit', advisorArmy: army }, pikeman, 'en')
      .candidate.count,
  ).toBe(12)
  expect(
    creatureRecruitAdvice(
      { mode: 'creature', advisorArmy: army, advisorCandidateCount: 7 },
      pikeman,
      'fr',
    ).candidate.count,
  ).toBe(7)
  expect(
    creatureRecruitAdvice(
      { mode: 'creature', advisorArmy: army },
      pikeman,
      'en',
    ).candidate.count,
  ).toBe(12)
  expect(
    creatureRecruitAdvice(
      { mode: 'creature', advisorArmy: army },
      { ...pikeman, count: 0, growth: 14 },
      'en',
    ).candidate.count,
  ).toBe(14)
  const sameName = { slots: [{ ...pikeman, id: undefined }] }
  expect(
    creatureRecruitAdvice(
      { mode: 'creature', advisorArmy: sameName },
      pikeman,
      'en',
    ),
  ).toBeNull()
  const merge = { slots: [{ ...pikeman, id: 8, name: 'Other' }] }
  expect(
    creatureRecruitAdvice(
      { mode: 'creature', advisorArmy: merge },
      { ...pikeman, id: 8, name: 'Other' },
      'en',
    ),
  ).toBeNull()
})
