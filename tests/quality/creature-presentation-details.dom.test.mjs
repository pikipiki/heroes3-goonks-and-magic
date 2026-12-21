import { uninstrumentedUserEvent as userEvent, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  canvasContext,
  hallDouble,
  mountPresentation,
  pikeman,
  useStyleIterator,
} from './creature-presentation-fixtures.mjs'

const hall = vi.hoisted(() => {
  globalThis.Image = class QuietImage {
    decode() {
      return Promise.resolve()
    }
  }
  return { current: null }
})
vi.mock('../../web/recruitment-families.mjs', () => ({
  createRecruitmentHall: () => hall.current,
}))
vi.mock('../../web/creature-portraits.mjs', () => ({
  creaturePortrait: (unit) => `<i class="portrait" data-id="${unit.id}"></i>`,
}))

const { createCreaturePresentation } =
  await import('../../web/creature-presentation.mjs')

useStyleIterator()
let context
beforeEach(() => {
  context = canvasContext()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const mount = () => {
  hall.current = hallDouble()
  return mountPresentation(createCreaturePresentation)
}
const creatureState = (unit, extra = {}) => ({
  mode: 'creature',
  creatureUnit: unit,
  ...extra,
})
const narrative = (view) =>
  view.panel.querySelector('.creature-description').textContent

it('explains stack experience and refreshes it even when the rank stays the same', () => {
  const view = mount()
  const unit = {
    ...pikeman,
    experienceRank: 4,
    experiencePerUnit: 80,
    experienceEnabled: true,
    experienceToNextRank: 30,
    experienceBonuses: ['Attack {+2}'],
    experienceRanks: [
      { rank: 0, threshold: 0, bonuses: [] },
      { rank: 4, threshold: 70, bonuses: ['Attack {+2}'] },
      { rank: 5, threshold: 110, bonuses: ['Attack {+3}', 'Extra strike'] },
    ],
  }
  const experience = () =>
    view.panel.querySelector('[data-creature-experience]')
  view.presentation.update(creatureState(unit))
  expect(experience()).toBeNull()
  view.click('[data-creature-tab="statistics"]')
  expect(view.panel.querySelector('.creature-description')).toBeNull()
  expect(experience().textContent).toContain('Rank 4 / 10')
  expect(experience().textContent).toContain('80 / 110 XP')
  expect(experience().querySelector('li strong').textContent).toBe('+2')
  expect(experience().querySelector('[data-rank-preview-host]')).toBeNull()
  expect(experience().textContent).not.toContain('No change in powers')

  view.presentation.update(creatureState({ ...unit, experiencePerUnit: 90 }))
  expect(experience().textContent).toContain('90 / 110 XP')
  view.presentation.update(
    creatureState({
      ...unit,
      experienceRanks: unit.experienceRanks.filter((entry) => entry.rank !== 4),
    }),
  )
  expect(
    experience()
      .querySelector('[role="progressbar"]')
      .getAttribute('aria-valuenow'),
  ).toMatch(/^72\.7/)
  view.presentation.update(
    creatureState({ ...unit, experienceRank: 10, experienceBonuses: [] }),
  )
  expect(experience().textContent).toContain('Maximum rank reached.')
  expect(experience().textContent).not.toContain('no active rank bonuses')
  view.presentation.update(
    creatureState({ ...pikeman, experienceRank: 1, experiencePerUnit: 15 }),
  )
  expect(experience().textContent).toContain('15 XP')

  localeSession.language = 'fr'
  view.presentation.update(creatureState(unit))
  expect(experience().textContent).toContain('Bonus du rang actuel')
  expect(experience().textContent).not.toContain('Aucun changement de pouvoir')
  view.presentation.update(
    creatureState({ ...unit, experienceRank: 10, experienceBonuses: [] }),
  )
  expect(experience().textContent).toContain('Rang maximal atteint.')
  expect(experience().textContent).toContain('Rang 10 / 10')
  view.presentation.update(creatureState({ ...unit, experienceEnabled: false }))
  expect(experience()).toBeNull()
  expect(view.panel.querySelector('[role="tablist"]')).toBeNull()
  expect(narrative(view)).toBe(
    'Les caractéristiques ci-dessus décrivent cette créature.',
  )
  view.presentation.update(creatureState(unit))
  expect(experience()).toBeNull()
  expect(
    view.panel.querySelector('[data-creature-tab="description"]'),
  ).not.toBeNull()
})

it('describes a creature from its flags, abilities and active spells', () => {
  const view = mount()
  view.presentation.update({ mode: 'map' })
  expect(view.panel.hidden).toBe(true)
  view.presentation.update(
    creatureState({
      ...pikeman,
      nativeFlags: { flying: true, undead: true, nonLiving: true },
      shooter: true,
      abilities: ['Strikes {twice}'],
    }),
  )
  expect(view.root.dataset.creatureView).toBe('creature')
  expect(view.panel.querySelector('h2').textContent).toBe('Pikeman <A>')
  expect(narrative(view)).toBe(
    'This creature can fly. It can attack at range. Undead creature. Non-living creature.',
  )
  expect(
    view.panel.querySelector('.creature-abilities strong').textContent,
  ).toBe('twice')
  view.presentation.update(
    creatureState({
      ...pikeman,
      nativeFlags: { flying: false },
      shooter: false,
    }),
  )
  expect(narrative(view)).toBe(
    'This creature moves on the ground. It attacks in melee.',
  )
  expect(view.panel.querySelector('.creature-no-abilities').textContent).toBe(
    'No special abilities.',
  )
  view.presentation.update(
    creatureState({ ...pikeman, description: 'Brave <soldier>' }),
  )
  expect(narrative(view)).toBe('Brave <soldier>')
  const description = view.panel.querySelector(
    '[data-creature-detail="description"]',
  )
  expect(description.querySelectorAll('.creature-facts dd')).toHaveLength(5)
  expect(view.panel.querySelector('[role="tablist"]')).toBeNull()
  view.presentation.update(
    creatureState({
      ...pikeman,
      inCombat: true,
      spellEffects: [
        { name: 'Bless', turns: 0 },
        { name: 'Haste', turns: 2 },
      ],
    }),
  )
  expect(view.panel.textContent).toMatch(
    /Active spellsBless · permanentHaste · 2 rounds/,
  )
  view.presentation.update(creatureState(undefined))
  expect(view.panel.querySelector('h2').textContent).toBe('Creature')
  expect(narrative(view)).toBe('The attributes above describe this creature.')
})

it('describes a creature in French', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class QuietResizeObserver {
      observe() {}
      disconnect() {}
    },
  )
  const view = mount()
  localeSession.language = 'fr'
  view.presentation.update(
    creatureState({
      ...pikeman,
      nativeFlags: { flying: true, undead: true, nonLiving: true },
      shooter: true,
      inCombat: true,
      spellEffects: [
        { name: 'Bless', turns: -1 },
        { name: 'Haste', turns: 3 },
      ],
    }),
  )
  expect(narrative(view)).toBe(
    'Cette créature peut voler. Elle peut attaquer à distance. Créature mort-vivante. Créature non vivante.',
  )
  expect(view.panel.textContent).toMatch(
    /Sorts actifsBless · permanentHaste · 3 tours/,
  )
  expect(view.panel.querySelector('.creature-no-abilities').textContent).toBe(
    'Aucune capacité spéciale.',
  )
  view.presentation.update(
    creatureState({
      ...pikeman,
      nativeFlags: { flying: false },
      shooter: false,
      abilities: ['Bouclier'],
    }),
  )
  expect(narrative(view)).toBe(
    'Cette créature se déplace au sol. Elle attaque au corps à corps.',
  )
  expect(view.panel.querySelector('.creature-abilities h4').textContent).toBe(
    'Capacités spéciales',
  )
  view.presentation.update(creatureState(undefined))
  expect(view.panel.querySelector('h2').textContent).toBe('Créature')
  expect(narrative(view)).toBe(
    'Les caractéristiques ci-dessus décrivent cette créature.',
  )
})

it('offers upgrades, closes the sheet and keeps an unchanged render', () => {
  const view = mount()
  const upgrades = [
    {
      id: 2,
      name: 'Halberdier',
      cost: [0, 0, 0, 0, 0, 0, 240],
      affordable: true,
    },
    { id: 3, name: 'Guard', cost: [1, 0, 0, 0, 0, 0, 0], affordable: false },
  ]
  view.presentation.update(
    creatureState(pikeman, { creatureUpgrades: upgrades }),
  )
  const options = [...view.panel.querySelectorAll('.creature-upgrade')]
  expect(options).toHaveLength(2)
  expect(options[0].textContent).toMatch(/Halberdier × 12/)
  expect(options[1].querySelector('button').disabled).toBe(true)
  expect(options[1].querySelector('button').textContent).toBe(
    'Not enough resources',
  )
  view.click('[data-upgrade="2"]')
  expect(view.command).toHaveBeenLastCalledWith(59, 2)
  expect(
    view.panel.querySelector('[data-upgrade="2"]').getAttribute('aria-busy'),
  ).toBe('true')
  view.click('[data-presentation-close]')
  expect(view.command).toHaveBeenLastCalledWith(43)
  const heading = view.panel.querySelector('h2')
  view.presentation.update(
    creatureState(pikeman, { creatureUpgrades: upgrades }),
  )
  expect(view.panel.querySelector('h2')).toBe(heading)
  view.presentation.update(
    creatureState(undefined, {
      creatureUpgrades: [{ ...upgrades[0], cost: undefined }],
    }),
  )
  expect(view.panel.querySelector('.creature-upgrade strong').textContent).toBe(
    'Halberdier × 1',
  )
  view.presentation.update({ mode: 'map' })
  expect(view.panel.childElementCount).toBe(0)
  expect(hall.current.reset).toHaveBeenCalledOnce()
  view.presentation.update({ mode: 'map' })
  expect(hall.current.reset).toHaveBeenCalledOnce()
})

it('keeps painted previews across a re-render', () => {
  const view = mount()
  view.presentation.update(creatureState(pikeman))
  context.drawImage.mockClear()
  const canvas = view.panel.querySelector('[data-preview-creature="1"]')
  canvas.width = 50
  canvas.height = 40
  view.presentation.update(creatureState({ ...pikeman, count: 13 }))
  const next = view.panel.querySelector('[data-preview-creature="1"]')
  expect(next).not.toBe(canvas)
  expect(next.width).toBe(50)
  expect(context.drawImage).toHaveBeenCalledTimes(2)
  view.presentation.update(creatureState({ ...pikeman, id: 9, count: 14 }))
  expect(view.panel.querySelector('[data-preview-creature="9"]').width).toBe(
    300,
  )
})

it('keeps the active creature description when clicking its tab or its text', async () => {
  const view = mount()
  const description = 'A trained pikeman protects the front line.'
  view.presentation.update(
    creatureState({
      ...pikeman,
      description,
      experienceRank: 4,
      experienceEnabled: true,
      experiencePerUnit: 80,
    }),
  )
  const scoped = within(view.panel)
  const tab = scoped.getByRole('tab', { name: 'Description', selected: true })
  const panel = scoped.getByRole('tabpanel', { name: 'Description' })
  const content = within(panel).getByText(description)

  await userEvent.click(tab)
  expect(within(panel).getByText(description)).toBe(content)
  await userEvent.click(content)
  expect(within(panel).getByText(description)).toBe(content)
  expect(scoped.getByRole('tab', { name: 'Description', selected: true })).toBe(tab)
})
