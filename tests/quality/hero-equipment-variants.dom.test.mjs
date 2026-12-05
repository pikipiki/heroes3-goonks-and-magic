import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'

const originalDecode = HTMLImageElement.prototype.decode
let createHeroEquipment

beforeAll(async () => {
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue()
  createHeroEquipment = (await import('../../web/hero-equipment.mjs'))
    .createHeroEquipment
})
afterAll(() => {
  HTMLImageElement.prototype.decode = originalDecode
})
afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  localeSession.language = 'en'
})

function mountEquipment(language, options = {}) {
  localeSession.language = language
  const root = document.createElement('main')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  const equipment = createHeroEquipment({ root, command, ...options })
  const panel = root.querySelector('.hero-equipment-page')
  const tab = (name) => panel.querySelector(`[data-hero-tab="${name}"]`).click()
  return { root, command, equipment, panel, tab }
}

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

const armyState = (slots, hero = {}) => ({
  mode: 'hero',
  turn: true,
  heroWindow: { id: 5, name: 'Orrin', slots: [], backpack: [], ...hero },
  armies: [{ id: 5, name: 'Orrin', slots }],
})
const pikemen = { id: 1, name: 'Pikeman', count: 10 }
const single = { id: 2, name: 'Archer', count: 1 }

it('updates army slots in place with English labels and hints', () => {
  const view = mountEquipment('en')
  view.equipment.showArmy()
  view.equipment.update(armyState([pikemen, single]))
  view.equipment.showArmy()
  const description = () =>
    view.panel.querySelector('.hero-artifact-detail .hero-artifact-description')
  view.panel.querySelector('[data-army-slot="1"]').click()
  view.equipment.update(armyState([pikemen, single, null]))
  view.equipment.update(armyState([null, single, pikemen]))
  expect(
    view.panel.querySelector('[data-army-slot="0"]').getAttribute('aria-label'),
  ).toBe('Empty slot #1')
  expect(
    view.panel.querySelector('[data-army-slot="2"]').getAttribute('aria-label'),
  ).toBe('Pikeman × 10')
  expect(view.panel.querySelector('.hero-army-help').textContent).toBe(
    'Hero army (7 slots): tap a unit to split or view animated details.',
  )
  expect(
    description()?.textContent ?? 'Tap another slot to move or merge.',
  ).toBe('Tap another slot to move or merge.')
  view.panel.querySelector('[data-army-slot="2"]').click()
  view.equipment.update(armyState([null, single, { ...pikemen, count: 9 }]))
  view.panel.querySelector('[data-army-slot="0"]').click()
  view.equipment.update(armyState([null, single, pikemen], { owned: false }))
  view.equipment.update(armyState([], { owned: false }))
  expect(view.panel.querySelector('[data-hero-upgrade-all]').disabled).toBe(
    true,
  )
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

it('prefers the native hero ID when another army has the same name', () => {
  const onManage = vi.fn()
  const onUpgradeAll = vi.fn()
  const { panel, equipment, command } = mountEquipment('en', {
    onManage,
    onUpgradeAll,
  })
  equipment.showArmy()
  equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: { id: 12, name: 'Orrin', owned: true },
    armies: [
      { id: 5, name: 'Orrin', slots: [{ id: 1, name: 'Pikeman', count: 2 }] },
      { id: 12, name: 'Orrin', slots: [{ id: 2, name: 'Archer', count: 4 }] },
    ],
  })

  const slot = panel.querySelector('[data-army-slot="0"]')
  expect(slot.getAttribute('aria-label')).toBe('Archer × 4')
  panel.querySelector('[data-hero-upgrade-all]').click()
  expect(onUpgradeAll).toHaveBeenCalledExactlyOnceWith(12)
  slot.click()
  panel.querySelector('[data-hero-manage-troops]').click()
  expect(onManage).toHaveBeenCalledExactlyOnceWith(12, 0)
  panel.querySelector('[data-hero-army-details]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 12, 0)
})

it.each([
  ['en', 'Troop items', 'Troop equipment', 'Confirm equipment'],
  [
    'fr',
    'Objets de troupe',
    'Équipement des troupes',
    'Confirmer l’équipement',
  ],
])(
  'opens equipment for the selected troop and waits for the engine in %s',
  (language, openLabel, title, confirmLabel) => {
    const view = mountEquipment(language)
    const archer = { slot: 2, id: 2, name: 'Archer', count: 10 }
    const banner = { id: 13, name: 'Banner', backpackSlot: 22, allowed: true }
    const infantry = { slot: 0, id: 1, name: 'Pikeman', count: 20 }
    const troop = { ...archer, inventory: [banner] }
    const state = {
      mode: 'hero',
      turn: true,
      heroWindow: { id: 7, name: 'Orrin', owned: true },
      armies: [{ id: 7, slots: [infantry, null, archer] }],
      troopEquipment: { heroId: 7, canAct: true, troops: [infantry, troop] },
    }
    view.equipment.update(state)
    view.tab('army')
    const selectedSlot = () => view.panel.querySelector('[data-army-slot="2"]')
    selectedSlot().click()
    const open = view.panel.querySelector('[data-hero-troop-equipment]')
    expect(open.textContent).toBe(openLabel)
    open.click()

    const equipment = view.root.querySelector('.troop-equipment-page')
    const confirm = equipment.querySelector('[data-troop-confirm]')
    expect(equipment.hidden).toBe(false)
    expect(equipment.querySelector('h2').textContent).toBe(title)
    expect(equipment.querySelector('[data-troop-select]').value).toBe('2')
    expect(confirm.disabled).toBe(true)
    equipment.querySelector('[data-troop-item="13"]').click()
    expect(confirm.textContent).toBe(confirmLabel)
    confirm.click()
    confirm.click()
    expect(view.command.mock.calls).toEqual([[101, 7, 2, 22, 13, -1]])
    expect(confirm.disabled).toBe(true)

    view.equipment.update({
      ...state,
      troopEquipment: {
        ...state.troopEquipment,
        troops: [infantry, { ...troop, equipped: banner, inventory: [] }],
      },
    })
    const equipped = equipment.querySelector('.troop-current strong')
    expect(equipped.textContent).toBe('Banner')
    equipment.querySelector('[data-troop-back]').click()
    expect(equipment.hidden).toBe(true)
    expect(selectedSlot().getAttribute('aria-pressed')).toBe('true')
  },
)
