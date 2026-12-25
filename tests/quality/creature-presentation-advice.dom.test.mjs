import { screen, userEvent, within } from 'storybook/test'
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

vi.mock('../../web/recruitment-hall.mjs', () => ({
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

const user = userEvent.setup()
const adviceName = /^Pikeman <A> : /u

const adviceTriggers = () =>
  screen.queryAllByRole('button', { name: adviceName })

const stage = (view) =>
  within(view.panel)
    .getByLabelText(/^Animated/u)
    .closest('.creature-stage')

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

it('adds, moves and removes the recruitment advice trigger', async () => {
  const view = mount()
  const army = angelArmy

  view.presentation.update(recruitState(pikeman, { advisorArmy: army }))

  const [trigger] = adviceTriggers()

  expect(trigger).toBeTruthy()
  expect(stage(view).classList.contains('creature-stage--advice')).toBe(true)

  await user.click(trigger)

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

  expect(adviceTriggers()).toEqual([trigger])

  view.presentation.update({
    mode: 'creature',
    creatureUnit: pikeman,
    advisorArmy: army,
    advisorCandidateCount: 2,
  })

  expect(adviceTriggers()).toHaveLength(1)

  view.presentation.update({
    mode: 'creature',
    creatureUnit: { ...pikeman, count: 13 },
    advisorArmy: army,
    advisorCandidateCount: 2,
  })

  expect(adviceTriggers()).toHaveLength(1)

  view.presentation.update({
    mode: 'creature',
    creatureUnit: { ...pikeman, count: 14 },
  })

  expect(adviceTriggers()).toEqual([])

  view.presentation.update({ mode: 'fort', turn: true, advisorArmy: army })

  expect(adviceTriggers()).toEqual([])
})

it('renders every recruit trait combination and drops stale advice in place', async () => {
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

  expect(view.panel.textContent).toMatch(/GroundSteady/u)
  expect(view.panel.textContent).toContain('Cost per creatureMithril5')

  view.presentation.update({
    mode: 'recruit',
    recruitUnit: {
      ...pikeman,
      id: 7,
      nativeFlags: { flying: true },
      shooter: true,
    },
  })

  expect(view.panel.textContent).toContain('FlyingRanged')

  const army = angelArmy

  view.presentation.update(recruitState(pikeman, { advisorArmy: army }))

  const [trigger] = adviceTriggers()

  view.presentation.update(recruitState(undefined))

  expect(adviceTriggers()).toEqual([])
  expect(stage(view).classList.contains('creature-stage--advice')).toBe(false)
  expect(
    screen.getByLabelText(/^Animated\s*$/u).getAttribute('aria-label'),
  ).toBe('Animated ')

  await user.click(trigger)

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
  await user.click(stray)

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

it('uses the native reduction of the army and ignores it on a projected recruit', () => {
  const settings = { mode: 'recruit', recruitAmount: 3, advisorArmy: angelArmy }
  const baseline = creatureRecruitAdvice(settings, pikeman, 'en')
  const measured = { melee: 80, ranged: 80 }
  const army = {
    slots: angelArmy.slots.map((stack) => ({
      ...stack,
      physicalDamageReduction: measured,
    })),
  }
  const advice = creatureRecruitAdvice(
    { ...settings, advisorArmy: army },
    { ...pikeman, physicalDamageReduction: measured },
    'en',
  )

  expect(advice.candidate.count).toBe(3)
  expect(advice.advice.candidateScore).toBe(baseline.advice.candidateScore)
  expect(advice.advice.targetScore).toBeGreaterThan(baseline.advice.targetScore)
})
