import { heroArmySlotName } from './hero-army-test-names.mts'
import { screen, within } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { setLanguage } from '../../web/i18n.mjs'
import {
  armyState,
  mountEquipment,
  pikemen,
} from './hero-equipment-variant-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const tabNames = {
  sets: /^(?:Ensembles|Artifact sets|Panoplies)/u,
  skills: /^(?:Compétences|Skills)/u,
  army: /^(?:Armée|Army)/u,
  worn: /^(?:Équipement|Equipment)/u,
  henchman: /^(?:Acolyte|Henchman|Écuyer|Compagnon)/u,
  backpack: /^(?:Sac|Backpack) · /u,
}

function openEquipment(language, options) {
  const view = mountEquipment(language, options)
  const player = playerControls(view.panel)

  const tabControl = (key) =>
    player.findButton(tabNames[key]) ??
    within(view.panel).getByRole('tab', { name: tabNames[key] })

  const tab = (key) => player.user.click(tabControl(key))

  const selected = (key) =>
    player.button(tabNames[key]).getAttribute('aria-pressed') === 'true'

  return { ...view, player, tab, selected }
}

const henchmanAction = /^(?:Renvoyer|Dismiss)$/u
const returnBanner = /^(?:Remettre dans le sac|Return to backpack)$/u
const progression = {
  family: 'Gnolls <x>',
  attackDefense: 2,
  damage: 3,
  healthPercent: 4,
}
const effects = [
  { kind: 65, delta: 0, remainingDays: 2, permanent: false },
  { kind: 65, delta: 7, remainingDays: 1, permanent: false },
  { kind: 4, delta: -3, remainingDays: 0, permanent: false },
  { kind: 4, delta: 9, remainingDays: 5, permanent: true },
  { kind: 12, delta: 1, remainingDays: 1 },
  { kind: 4, delta: 1.5, remainingDays: 1 },
]

it('shows set effects and the next threshold, then returns to equipment if no set remains', async () => {
  const view = openEquipment('fr')
  const artifactSets = [
    {
      key: 'dragon',
      equipped: 3,
      pieces: [{ name: 'Couronne <dragon>', equipped: true, owned: true }],
      active: [{ key: 'power', amount: 3 }],
      nextCount: 4,
      next: [{ key: 'magicCriticalChance', amount: 5 }],
    },
  ]

  view.equipment.update(armyState([], { artifactSets }))
  await view.tab('sets')

  const card = () => screen.getByRole('article')

  expect(card().textContent).toContain('Couronne <dragon>')
  expect(card().textContent).toContain('Puissance +3')
  expect(card().textContent).toContain('Nouveaux totaux à 4 pièces')
  expect(card().textContent).toContain('chance de critique magique +5')

  setLanguage('en')

  expect(view.selected('sets')).toBe(true)
  expect(card().textContent).toContain('Changed totals at 4 pieces')

  view.equipment.update(armyState([], { artifactSets: [] }))
  setLanguage('fr')

  expect(view.selected('worn')).toBe(true)
})

it('requests artifact rebalance only on the active turn and reports it in English', async () => {
  const notify = vi.fn()
  const { command, equipment, player } = openEquipment('en', { notify })
  const state = armyState([pikemen], { canRebalanceSourceArtifacts: true })

  const rebalance = () => player.button('Rebalance')

  equipment.update({ ...state, turn: false })

  expect(rebalance().disabled).toBe(true)

  await player.user.click(rebalance())

  expect(command).not.toHaveBeenCalled()
  expect(notify).not.toHaveBeenCalled()

  equipment.update(state)

  expect(rebalance().disabled).toBe(false)

  await player.user.click(rebalance())

  expect(command).toHaveBeenCalledExactlyOnceWith(102, state.heroWindow.id)
  expect(notify).toHaveBeenCalledExactlyOnceWith('Artifact refresh requested.')
})

it('describes specialties and campaign effects in French', async () => {
  const view = openEquipment('fr')
  const hero = {
    id: 3,
    name: 'Gru',
    specialty: {
      name: 'Gnolls',
      icon: 1,
      description: 'Pack',
      sourceProgression: { ...progression, warMachines: true },
    },
    campaignEffects: effects,
    slots: [],
    backpack: [],
  }

  view.equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: hero,
    armies: [],
  })
  await view.tab('skills')

  const text = view.panel.textContent

  expect(text).toContain(
    'Bonus TUM en combat uniquement · Baliste, tente et chariot : +2 DEF (ATK pour la baliste)',
  )
  expect(text).toContain('+3 dégâts de baliste · +4% PV')
  expect(text).toContain('Effets de campagne')
  expect(text).toContain('Déplacement : 0 par jour · 2 jours restants')
  expect(text).toContain('Déplacement : +7 par jour · 1 jour restant')
  expect(text).toContain('Or : −3 par jour · Dernier jour')
  expect(text).toContain('Or : +9 par jour · Permanent')

  const campaign = screen.getByText('Effets de campagne').parentElement

  expect(within(campaign).getAllByRole('listitem')).toHaveLength(4)
  expect(text).toContain('No secondary skills learned.')

  view.equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: {
      ...hero,
      specialty: { ...hero.specialty, sourceProgression: progression },
    },
    armies: [],
  })

  expect(view.panel.textContent).toContain(
    'Gnolls <x> : +2 ATK/DEF · +3 dégâts · +4% PV',
  )
})

it('describes plain specialties and remaining days in English', async () => {
  const view = openEquipment('en')
  const hero = {
    id: 4,
    name: 'Tark',
    specialty: {
      name: 'Gnolls',
      icon: 1,
      description: 'Pack',
      sourceProgression: progression,
    },
    campaignEffects: effects.slice(0, 2),
    slots: [],
    backpack: [],
  }

  view.equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: hero,
    armies: [],
  })
  await view.tab('skills')

  expect(view.panel.textContent).toContain(
    'Gnolls <x> : +2 ATK/DEF · +3 damage · +4% HP',
  )
  expect(view.panel.textContent).toContain(
    'Movement : 0 per day · 2 days remaining',
  )
  expect(view.panel.textContent).toContain(
    'Movement : +7 per day · 1 day remaining',
  )

  view.equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: {
      ...hero,
      specialty: { name: 'Plain' },
      campaignEffects: 'none',
    },
    armies: [],
  })

  expect(view.panel.textContent).toContain('Plain')
  expect(view.panel.textContent).not.toMatch(/ATK\/DEF|per day/u)
})

it('renders the hire army in French and queues one henchman action per revision', async () => {
  const view = openEquipment('fr')
  const henchman = {
    revision: 1,
    alive: true,
    level: 1,
    canEquipHeldBanner: false,
    unit: { ...pikemen, attack: 4 },
  }

  view.equipment.update(armyState([pikemen], { owned: false }))
  await view.tab('army')
  view.equipment.update(armyState([pikemen, null], { owned: false }))
  await view.player.press(heroArmySlotName('Emplacement libre #2'))
  await view.tab('worn')
  view.equipment.update(armyState([pikemen], { henchman }))
  await view.tab('henchman')

  const action = () => view.player.findButton(henchmanAction)

  expect(action()).not.toBeNull()

  await view.player.user.dblClick(action())

  expect(
    view.command.mock.calls.filter((call) => call[0] === 112),
  ).toHaveLength(1)

  view.equipment.update(
    armyState([pikemen], { henchman: { ...henchman, revision: 2 } }),
  )
  view.equipment.update(
    armyState([pikemen], { id: 6, henchman: { ...henchman, revision: 2 } }),
  )
  view.equipment.update({ ...armyState([pikemen], { henchman }), turn: false })

  expect(action().disabled).toBe(true)

  await view.player.user.click(action())
  view.equipment.update(
    armyState([pikemen], { henchman, picked: { name: 'Banner' } }),
  )

  expect(view.player.button(tabNames.henchman).disabled).toBe(true)
})

it('keeps a hireable hero’s artifacts read-only then uses the hired hero’s backpack', async () => {
  const { equipment, player, tab, command } = openEquipment('en')
  const ring = { slot: 19, name: 'Ring', allowed: true }
  const hiredHero = { owned: true, backpack: [ring] }
  const hireableHero = { ...hiredHero, owned: false }

  const ringSlot = () => player.button(/Ring/u)

  const move = () => player.findButton(/^(?:Move|Pick up)/u)

  const hint = (text) => screen.queryByText(text)

  equipment.update(armyState([], hireableHero))
  await tab('backpack')
  await player.user.click(ringSlot())

  expect(hint('Select an item to read its effects.')).toBeTruthy()
  expect(move()).toBeNull()
  expect(command).not.toHaveBeenCalled()

  equipment.update(armyState([], hiredHero))

  expect(hint('Select an item to read its effects or move it.')).toBeTruthy()
  expect(move().disabled).toBe(false)

  await player.user.click(move())

  expect(command).toHaveBeenCalledExactlyOnceWith(62, ring.slot)
})

it.each([
  ['fr', 'Donner la bannière portée'],
  ['en', 'Give held banner'],
])(
  'waits for native confirmation of the held banner in %s',
  async (language, label) => {
    const view = openEquipment(language)
    const hero = {
      picked: { name: 'Warlord’s Banner' },
      henchman: {
        revision: 4,
        unit: pikemen,
        alive: true,
        level: 1,
        bannerEnabled: true,
        bannerStyle: -1,
        canEquipHeldBanner: true,
      },
    }
    const initial = armyState([pikemen], hero)

    view.equipment.update(initial)

    const { player } = view

    const give = () => player.findButton(label)

    const giveBack = () => player.button(returnBanner)

    await view.tab('henchman')

    expect(player.button(henchmanAction).disabled).toBe(true)

    await player.user.click(give())

    expect(view.command).toHaveBeenCalledExactlyOnceWith(112, 5, 6, -1, -1, 4)
    expect(give().disabled).toBe(true)

    const waiting = structuredClone(initial)

    waiting.heroWindow.mana = 7
    view.equipment.update(waiting)

    expect(give().disabled).toBe(true)

    await player.user.click(give())

    expect(view.command).toHaveBeenCalledOnce()

    const accepted = structuredClone(waiting)

    accepted.heroWindow.picked = null
    accepted.heroWindow.henchman = {
      ...hero.henchman,
      revision: 5,
      bannerStyle: 0,
      canEquipHeldBanner: false,
      canReturnBanner: true,
    }
    view.equipment.update(accepted)

    expect(give()).toBeNull()
    expect(giveBack().disabled).toBe(false)

    await player.user.click(giveBack())

    expect(view.command).toHaveBeenNthCalledWith(2, 112, 5, 5, -1, -1, 5)
  },
)
