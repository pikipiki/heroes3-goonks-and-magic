import { userEvent, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  canvasContext,
  hallDouble,
  mountPresentation,
  pikeman,
  useStyleIterator,
} from './creature-presentation-fixtures.mts'

const hall = vi.hoisted(() => {
  globalThis.Image = class QuietImage {
    decode() {
      return Promise.resolve()
    }
  }

  return { current: null }
})

vi.mock('../../web/recruitment-hall.mjs', () => ({
  createRecruitmentHall: () => hall.current,
}))
vi.mock('../../web/creature-portraits.mjs', async (importOriginal) => ({
  ...(await importOriginal()),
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

const abilitiesTitle = 'Capacités spéciales'

const button = (view, name) =>
  within(view.panel).queryByRole('button', { name })

const press = (view, name) =>
  userEvent.click(within(view.panel).getByRole('button', { name }))

const title = (view) => within(view.panel).getByRole('heading', { level: 2 })

const paragraphs = (view) =>
  within(view.panel)
    .getAllByRole('paragraph')
    .map((paragraph) => paragraph.textContent)

const narrative = (view) => paragraphs(view)[0]

it('explains stack experience and refreshes it even when the rank stays the same', async () => {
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
    within(view.panel).queryByRole('region', {
      name: /^(?:Troop experience|Expérience de la troupe)$/u,
    })

  view.presentation.update(creatureState(unit))

  expect(experience()).toBeNull()
  expect(narrative(view)).toBe('The attributes above describe this creature.')

  const experienceTab = within(view.panel).getByRole('tab', {
    name: 'Troop experience',
  })

  await userEvent.click(experienceTab)
  await userEvent.click(experienceTab)

  expect(within(view.panel).queryByText(/describe this creature/u)).toBeNull()
  expect(experience().textContent).toContain('Rank 4 / 10')
  expect(experience().textContent).toContain('80 / 110 XP')

  const [bonus] = within(experience()).getAllByRole('listitem')

  expect(within(bonus).getByText('+2').tagName).toBe('STRONG')
  expect(within(experience()).queryByRole('slider')).toBeNull()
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
    within(experience()).getByRole('progressbar').getAttribute('aria-valuenow'),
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
  expect(within(view.panel).queryByRole('tablist')).toBeNull()
  expect(narrative(view)).toBe(
    'Les caractéristiques ci-dessus décrivent cette créature.',
  )

  view.presentation.update(creatureState(unit))

  expect(experience()).toBeNull()
  expect(
    within(view.panel).getByRole('tab', { name: 'Description' }),
  ).toBeTruthy()
})

it('describes a creature from its flags, abilities and active spells', () => {
  const view = mount()

  view.presentation.update({ mode: 'map' })

  expect(view.panel.isConnected).toBe(false)

  view.presentation.update(
    creatureState({
      ...pikeman,
      nativeFlags: { flying: true, undead: true, nonLiving: true },
      shooter: true,
      abilities: ['Strikes {twice}'],
    }),
  )

  expect(view.root.dataset.creatureView).toBe('creature')
  expect(title(view).textContent).toBe('Pikeman <A> × 12')
  expect(narrative(view)).toBe(
    'This creature can fly. It can attack at range. Undead creature. Non-living creature.',
  )

  const [ability] = within(view.panel).getAllByRole('listitem')

  expect(within(ability).getByText('twice').tagName).toBe('STRONG')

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
  expect(paragraphs(view)).toContain('No special abilities.')

  view.presentation.update(
    creatureState({ ...pikeman, description: 'Brave <soldier>' }),
  )

  expect(narrative(view)).toBe('Brave <soldier>')
  expect(within(view.panel).getAllByRole('definition')).toHaveLength(5)
  expect(within(view.panel).queryByRole('tablist')).toBeNull()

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

  expect(title(view).textContent).toBe('Creature')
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
  expect(paragraphs(view)).toContain('Aucune capacité spéciale.')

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
  expect(
    within(view.panel).getByRole('heading', { level: 4, name: abilitiesTitle }),
  ).toBeTruthy()

  view.presentation.update(creatureState(undefined))

  expect(title(view).textContent).toBe('Créature')
  expect(narrative(view)).toBe(
    'Les caractéristiques ci-dessus décrivent cette créature.',
  )
})

it('offers upgrades, closes the sheet and keeps an unchanged render', async () => {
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

  const options = within(view.panel).getAllByRole('article')

  expect(options).toHaveLength(2)
  expect(options[0].textContent).toMatch(/Halberdier × 12/)

  const guardUpgrade = button(view, 'Upgrade to Guard')

  expect(options[1].contains(guardUpgrade)).toBe(true)
  expect(guardUpgrade.disabled).toBe(true)
  expect(guardUpgrade.textContent).toBe('Not enough resources')

  await press(view, 'Upgrade to Halberdier')

  expect(view.command).toHaveBeenLastCalledWith(59, 2)
  expect(button(view, 'Upgrade to Halberdier').getAttribute('aria-busy')).toBe(
    'true',
  )

  await press(view, /^Close/u)

  expect(view.command).toHaveBeenLastCalledWith(43)

  const heading = title(view)

  view.presentation.update(
    creatureState(pikeman, { creatureUpgrades: upgrades }),
  )

  expect(title(view)).toBe(heading)

  view.presentation.update(
    creatureState(undefined, {
      creatureUpgrades: [{ ...upgrades[0], cost: undefined }],
    }),
  )

  expect(within(view.panel).getByText('Halberdier × 1')).toBeTruthy()

  view.presentation.update({ mode: 'map' })

  expect(view.panel.childElementCount).toBe(0)

  view.presentation.update({ mode: 'map' })

  expect(hall.current.update).toHaveBeenLastCalledWith({ mode: 'map' })
})

it('keeps painted previews across a re-render', () => {
  const view = mount()

  view.presentation.update(creatureState(pikeman))
  context.drawImage.mockClear()

  const preview = () => within(view.panel).getByLabelText(/^Animated/u)

  const canvas = preview()

  expect(canvas.dataset.previewCreature).toBe('1')

  canvas.width = 50
  canvas.height = 40
  view.presentation.update(creatureState({ ...pikeman, count: 13 }))

  const next = preview()

  expect(next.dataset.previewCreature).toBe('1')
  expect(next).not.toBe(canvas)
  expect(next.width).toBe(50)
  expect(context.drawImage).toHaveBeenCalledTimes(2)

  view.presentation.update(creatureState({ ...pikeman, id: 9, count: 14 }))

  expect(preview().dataset.previewCreature).toBe('9')
  expect(preview().width).toBe(300)
})
