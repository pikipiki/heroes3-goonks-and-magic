import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { firstPanel } from './first-panel.mjs'

const originalDecode = HTMLImageElement.prototype.decode
let armySlotMarkup
let createHeroEquipment

beforeAll(async () => {
  HTMLImageElement.prototype.decode = vi.fn().mockRejectedValue(new Error('no'))
  const mod = await import('../../web/hero-equipment.mjs')
  armySlotMarkup = mod.armySlotMarkup
  createHeroEquipment = mod.createHeroEquipment
})

afterAll(() => {
  HTMLImageElement.prototype.decode = originalDecode
})

afterEach(() => {
  vi.restoreAllMocks()
  delete window.goonkHeroIconAtlas
  delete window.goonkArtifactAtlas
  delete window.goonkArtifactIds
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  localeSession.language = 'en'
})

function mountView(language = 'en', options = {}) {
  localeSession.language = language
  const root = document.createElement('main')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  const equipment = createHeroEquipment({ root, command, ...options })
  const panel = firstPanel(equipment, root, '.hero-equipment-page', {
    mode: 'hero',
    heroWindow: {},
  })
  return { root, command, equipment, panel }
}

function sampleState(overrides = {}) {
  return {
    mode: 'hero',
    turn: true,
    heroWindow: {
      id: 7,
      name: 'Orrin',
      level: 5,
      className: 'Knight',
      canRebalanceSourceArtifacts: true,
      commanderIcon: 3,
      slots: [
        { slot: 14, name: 'Ammo Cart', icon: 1, allowed: true },
        { slot: 99, name: '', icon: 2, locked: true, allowed: false },
      ],
      backpack: [{ slot: 19, name: 'Ring', icon: 3, allowed: true }],
      skills: [],
      henchman: {
        revision: 1,
        name: 'Squire',
        level: 1,
        actions: [{ action: 1, label: 'Promote' }],
      },
    },
    armies: [
      {
        id: 7,
        name: 'Orrin',
        slots: [
          { id: 1, name: 'Archer', count: 5, shooter: true },
          { id: 2, name: 'Pikeman', count: 10 },
        ],
      },
    ],
    ...overrides,
  }
}

it('renders armySlotMarkup variants and exercises default createHeroEquipment callbacks', () => {
  const emptyEn = armySlotMarkup(0, null, {
    target: true,
    disabled: true,
    extraClass: 'custom',
    fr: false,
  })
  expect(emptyEn).toContain('Empty slot #1')
  expect(emptyEn).toContain('can-target custom')

  const filled = armySlotMarkup(
    1,
    { name: 'Elf', count: 4, shooter: true },
    {
      selected: true,
      target: true,
      disabled: true,
      extraClass: 'extra',
      ariaLabel: 'Custom Elf',
      fr: false,
    },
  )
  expect(filled).toContain('Custom Elf')
  expect(filled).toContain('selected can-target extra')

  const view = mountView('fr')
  const state = sampleState()
  view.equipment.update(state)
  view.panel.click()
  view.panel.querySelector('[data-hero-source-rebalance]').click()
  view.panel.querySelector('[data-hero-tab="army"]').click()
  view.panel.querySelector('[data-army-slot="0"]').click()
  view.panel.querySelector('[data-hero-manage-troops]').click()
  view.panel.querySelector('[data-hero-upgrade-all]').click()
  view.panel.querySelector('[data-hero-classic]').click()
  expect(view.root.dataset.heroView).toBe('classic')
})

it('handles army slot switching when off-turn, empty armies, incremental swaps and focus retention', () => {
  const view = mountView('en')
  const offTurn = sampleState({ turn: false })
  view.equipment.update(offTurn)
  view.panel.querySelector('[data-hero-tab="army"]').click()
  view.panel.querySelector('[data-army-slot="0"]').click()
  view.panel.querySelector('[data-army-slot="1"]').click()
  expect(
    view.panel
      .querySelector('[data-army-slot="1"]')
      .getAttribute('aria-pressed'),
  ).toBe('true')

  const updated = sampleState({
    turn: true,
    armies: [
      {
        id: 7,
        name: 'Orrin',
        slots: [
          null,
          { id: 2, name: 'Pikeman', count: 12 },
          { id: 3, name: 'Griffin', count: 1 },
        ],
      },
    ],
  })
  view.equipment.update(updated)
  view.panel.querySelector('[data-army-slot="2"]').click()
  view.panel.querySelector('[data-army-slot="2"]').focus()

  const switchedHero = sampleState({
    heroWindow: { ...sampleState().heroWindow, id: 8, name: 'Christian' },
  })
  view.equipment.update(switchedHero)
  expect(document.activeElement.dataset.armySlot).toBe('2')

  view.command.mockClear()
  view.equipment.update(sampleState({ armies: [] }))
  view.panel.querySelector('[data-army-slot="0"]').click()
  expect(view.command).not.toHaveBeenCalled()
})

it('handles deployment modes, hidden document painting, cached hero icon atlas and guarded clicks', () => {
  const view = mountView('en')
  view.equipment.update(sampleState({ mode: 'other' }))
  view.equipment.showDeployment(1)
  expect(view.command).not.toHaveBeenCalled()

  const mapState = sampleState({ mode: 'map' })
  view.equipment.update(mapState)
  view.equipment.showDeployment(2)
  expect(view.command).toHaveBeenCalledWith(55)

  view.equipment.update(sampleState())
  expect(view.equipment.paint(document.createElement('canvas'))).toBe(true)

  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  expect(view.equipment.paint(document.createElement('canvas'))).toBe(true)
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)

  const ctxStub = {
    clearRect: vi.fn(),
    drawImage: vi.fn(),
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctxStub)
  window.goonkHeroIconAtlas = { width: 384, height: 384 }
  view.equipment.paint(document.createElement('canvas'))
  const firstCalls = ctxStub.drawImage.mock.calls.length
  view.equipment.paint(document.createElement('canvas'))
  expect(ctxStub.drawImage.mock.calls.length).toBe(firstCalls)

  const disabledButton = document.createElement('button')
  disabledButton.disabled = true
  view.panel.append(disabledButton)
  disabledButton.click()
})

it('clamps a pending split when the native stack shrinks and ignores out-of-range input', () => {
  const view = mountView('en')
  const state = sampleState()
  view.equipment.update(state)
  view.panel.querySelector('[data-hero-tab="army"]').click()
  const source = view.panel.querySelector('[data-army-slot="1"]')
  source.click()
  source.focus()
  view.panel.querySelector('#hero-army-split').click()
  const countInput = view.panel.querySelector('#hero-army-split-num')
  expect(countInput.max).toBe('9')
  expect(countInput.value).toBe('5')

  countInput.value = '9'
  countInput.dispatchEvent(new Event('input', { bubbles: true }))
  countInput.value = '0'
  countInput.dispatchEvent(new Event('input', { bubbles: true }))
  const [army] = state.armies
  const [archers, pikemen] = army.slots
  view.equipment.update({
    ...state,
    armies: [{ ...army, slots: [archers, { ...pikemen, count: 4 }] }],
  })

  expect(document.activeElement).toBe(source)
  expect(countInput.max).toBe('3')
  expect(countInput.value).toBe('3')
  expect(view.command).not.toHaveBeenCalled()
  view.panel.querySelector('[data-army-slot="2"]').click()
  expect(view.command).toHaveBeenCalledExactlyOnceWith(11, 7, 1, 7, 2, 3)
})

it.each([
  {
    name: 'recruitable hero outside the player turn',
    owned: false,
    turn: false,
    opens: true,
  },
  {
    name: 'owned hero outside the player turn',
    owned: true,
    turn: false,
    opens: false,
  },
  {
    name: 'owned hero during the player turn',
    owned: true,
    turn: true,
    opens: true,
  },
])('uses the native spellbook command for $name', ({ owned, turn, opens }) => {
  const view = mountView('en')
  const state = sampleState({ turn })
  state.heroWindow.owned = owned
  state.heroWindow.slots.push({ slot: 17, name: 'Spellbook', icon: 12 })
  view.equipment.update(state)
  view.panel.querySelector('[data-hero-tab="worn"]').click()
  view.panel.querySelector('[data-hero-slot="17"]').click()
  if (opens) {
    expect(view.command).toHaveBeenCalledExactlyOnceWith(62, 17)
  } else {
    expect(view.command).not.toHaveBeenCalled()
    expect(view.panel.querySelector('[data-hero-move]').disabled).toBe(true)
  }
})

it.each([
  { field: 'canAssemble', commandValue: '0' },
  { field: 'canDisassemble', commandValue: '1' },
])(
  'locks artifact action $field when the turn ends',
  ({ field, commandValue }) => {
    const view = mountView('en')
    const state = sampleState()
    state.heroWindow.slots[0][field] = true
    view.equipment.update(state)
    view.panel.querySelector('[data-hero-slot="14"]').click()
    const selector = `[data-hero-combine="${commandValue}"]`
    expect(view.panel.querySelector(selector).disabled).toBe(false)

    view.equipment.update({ ...state, turn: false })
    const action = view.panel.querySelector(selector)
    expect(action.disabled).toBe(true)
    action.click()
    expect(view.command).not.toHaveBeenCalled()
  },
)

it('keeps the requested troop selected until the native engine confirms deployment', () => {
  const view = mountView('en')
  view.equipment.update({ mode: 'map', turn: true })
  view.equipment.showDeployment(1)
  expect(view.command.mock.calls).toEqual([[55]])
  expect(view.root.querySelector('.troop-deployment-page')).toBeNull()
  view.equipment.update({ mode: 'dialog', turn: true })
  expect(view.root.querySelector('.troop-deployment-page')).toBeNull()

  const troopDeployment = {
    heroId: 7,
    revision: 1,
    troops: [
      { slot: 0, name: 'Archer', count: 5, maximum: 4 },
      { slot: 1, name: 'Pikeman', count: 10, maximum: 9 },
    ],
    targets: [{ direction: 0, x: 4, y: 5, available: true }],
  }
  view.equipment.update(sampleState({ troopDeployment }))
  const deployment = view.root.querySelector('.troop-deployment-page')
  expect(deployment.querySelector('[data-deploy-troop]').value).toBe('1')
  expect(view.equipment.paint(document.createElement('canvas'))).toBe(true)

  deployment.querySelector('[data-deploy-direction="0"]').click()
  const confirm = deployment.querySelector('[data-deploy-confirm]')
  confirm.click()
  expect(view.command).toHaveBeenLastCalledWith(110, 7, 1, 1, 0, 0)
  view.equipment.update(sampleState({ troopDeployment }))
  expect(deployment.isConnected).toBe(true)
  expect(confirm.disabled).toBe(true)

  view.equipment.update(
    sampleState({ troopDeployment: { ...troopDeployment, revision: 2 } }),
  )
  expect(deployment.isConnected).toBe(false)
  expect(view.root.hasAttribute('data-troop-deployment')).toBe(false)
  expect(view.command).toHaveBeenCalledTimes(2)
})
