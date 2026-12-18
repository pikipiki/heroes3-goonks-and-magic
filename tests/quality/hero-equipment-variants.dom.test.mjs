import { expect, it, vi } from 'vitest'
import { setLanguage } from '../../web/i18n.mjs'
import {
  armyState,
  mountEquipment,
  pikemen,
} from './hero-equipment-variant-fixtures.mjs'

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

it('shows set effects and the next threshold, then returns to equipment if no set remains', () => {
  const view = mountEquipment('fr')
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
  view.tab('sets')
  const card = view.panel.querySelector('.artifact-set-card')
  expect(card.textContent).toContain('Couronne <dragon>')
  expect(card.textContent).toContain('Puissance +3')
  expect(card.textContent).toContain('Nouveaux totaux à 4 pièces')
  expect(card.textContent).toContain('chance de critique magique +5')
  setLanguage('en')
  expect(view.panel.dataset.inventory).toBe('sets')
  expect(view.panel.querySelector('.artifact-set-card').textContent).toContain(
    'Changed totals at 4 pieces',
  )
  view.equipment.update(armyState([], { artifactSets: [] }))
  setLanguage('fr')
  expect(view.panel.dataset.inventory).toBe('worn')
})

it('requests artifact rebalance only on the active turn and reports it in English', () => {
  const notify = vi.fn()
  const { command, equipment, panel } = mountEquipment('en', { notify })
  const state = armyState([pikemen], { canRebalanceSourceArtifacts: true })
  const rebalance = () => panel.querySelector('[data-hero-source-rebalance]')

  equipment.update({ ...state, turn: false })
  expect(rebalance().disabled).toBe(true)
  rebalance().click()
  expect(command).not.toHaveBeenCalled()
  expect(notify).not.toHaveBeenCalled()

  equipment.update(state)
  expect(rebalance().textContent).toBe('Rebalance')
  expect(rebalance().disabled).toBe(false)
  rebalance().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(102, state.heroWindow.id)
  expect(notify).toHaveBeenCalledExactlyOnceWith('Artifact refresh requested.')
})

it('describes specialties and campaign effects in French', () => {
  const view = mountEquipment('fr')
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
  view.tab('skills')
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
  expect(view.panel.querySelectorAll('.hero-campaign-effects li')).toHaveLength(
    4,
  )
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

it('describes plain specialties and remaining days in English', () => {
  const view = mountEquipment('en')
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
  view.tab('skills')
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
  expect(view.panel.querySelector('.hero-source-specialty')).toBeNull()
  expect(view.panel.querySelector('.hero-campaign-effects')).toBeNull()
})

it('renders the hire army in French and queues one henchman action per revision', () => {
  const view = mountEquipment('fr')
  const henchman = {
    revision: 1,
    alive: true,
    level: 1,
    canEquipHeldBanner: false,
    unit: { ...pikemen, attack: 4 },
  }
  view.equipment.update(armyState([pikemen], { owned: false }))
  view.tab('army')
  expect(view.panel.querySelector('.hero-army-help').textContent).toBe(
    'Armée du héros à recruter : touche une troupe pour consulter sa fiche.',
  )
  view.equipment.update(armyState([pikemen, null], { owned: false }))
  view.panel.querySelector('[data-army-slot="1"]').click()
  view.tab('worn')
  view.equipment.update(armyState([pikemen], { henchman }))
  view.tab('henchman')
  const action = () => view.panel.querySelector('[data-henchman-action]')
  expect(action()).not.toBeNull()
  action().click()
  action().click()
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
  action()?.click()
  view.equipment.update(
    armyState([pikemen], { henchman, picked: { name: 'Banner' } }),
  )
  expect(view.panel.querySelector('[data-hero-tab="henchman"]').disabled).toBe(
    true,
  )
})

it('keeps a hireable hero’s artifacts read-only then uses the hired hero’s backpack', () => {
  const { equipment, panel, tab, command } = mountEquipment('en')
  const ring = { slot: 19, name: 'Ring', allowed: true }
  const hiredHero = { owned: true, backpack: [ring] }
  const hireableHero = { ...hiredHero, owned: false }
  const ringSlot = () => panel.querySelector('[data-hero-slot="19"]')
  const move = () => panel.querySelector('[data-hero-move]')
  equipment.update(armyState([], hireableHero))
  tab('backpack')
  ringSlot().click()
  expect(panel.querySelector('.hero-artifact-description').textContent).toBe(
    'Select an item to read its effects.',
  )
  expect(move()).toBeNull()
  expect(command).not.toHaveBeenCalled()

  equipment.update(armyState([], hiredHero))
  expect(panel.querySelector('.hero-artifact-description').textContent).toBe(
    'Select an item to read its effects or move it.',
  )
  expect(move().disabled).toBe(false)
  move().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(62, ring.slot)
})

it.each([
  ['fr', 'Donner la bannière portée'],
  ['en', 'Give held banner'],
])(
  'waits for native confirmation of the held banner in %s',
  (language, label) => {
    const view = mountEquipment(language)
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
    const gear = (action) =>
      view.panel.querySelector(`[data-henchman-action="${action}"]`)
    view.tab('henchman')
    expect(gear(6).textContent).toBe(label)
    expect(gear(1).disabled).toBe(true)
    gear(6).click()
    expect(view.command).toHaveBeenCalledExactlyOnceWith(112, 5, 6, -1, -1, 4)
    expect(gear(6).disabled).toBe(true)

    const waiting = structuredClone(initial)
    waiting.heroWindow.mana = 7
    view.equipment.update(waiting)
    expect(gear(6).disabled).toBe(true)
    gear(6).click()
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
    expect(gear(6)).toBeNull()
    expect(gear(5).disabled).toBe(false)
    gear(5).click()
    expect(view.command).toHaveBeenNthCalledWith(2, 112, 5, 5, -1, -1, 5)
  },
)
