import { heroArmySlotName } from './hero-army-test-names.mts'
import { screen, within } from 'storybook/test'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { firstPanel } from './first-panel.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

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

  return { root, command, equipment, panel, player: playerControls(root) }
}

const openArmy = (view) => view.player.press(/^(?:Army|Armée) · /u)

const openWorn = (view) => view.player.press(/^Equipment/u)

const deploymentPage = () => screen.queryByRole('dialog')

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

it('renders armySlotMarkup variants and exercises default createHeroEquipment callbacks', async () => {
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
  await view.player.user.click(view.panel)
  await view.player.press('Rééquilibrer')

  expect(view.command).toHaveBeenLastCalledWith(102, 7)

  await openArmy(view)
  await view.player.press(heroArmySlotName('Archer × 5'))
  await view.player.press('Gérer la troupe')
  await view.player.press('Tout améliorer')
  await view.player.pressKey(view.player.button('Classic'))

  expect(view.root.dataset.heroView).toBe('classic')
})

it('handles army slot switching when off-turn, empty armies, incremental swaps and focus retention', async () => {
  const view = mountView('en')
  const offTurn = sampleState({ turn: false })

  view.equipment.update(offTurn)
  await openArmy(view)
  await view.player.press(heroArmySlotName('Archer × 5'))
  await view.player.press(heroArmySlotName('Pikeman × 10'))

  expect(view.player.button(heroArmySlotName('Pikeman × 10')).getAttribute('aria-pressed')).toBe(
    'true',
  )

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
  await view.player.press(heroArmySlotName('Griffin × 1'))

  expect(document.activeElement.dataset.armySlot).toBe('2')

  const switchedHero = sampleState({
    heroWindow: { ...sampleState().heroWindow, id: 8, name: 'Christian' },
  })

  view.equipment.update(switchedHero)

  expect(document.activeElement.dataset.armySlot).toBe('2')

  view.command.mockClear()
  view.equipment.update(sampleState({ armies: [] }))
  await view.player.press(heroArmySlotName('Empty slot #1'))

  expect(view.command).not.toHaveBeenCalled()
})

it('handles deployment modes, hidden document painting, cached hero icon atlas and guarded clicks', async () => {
  const view = mountView('en')

  view.equipment.update(sampleState({ mode: 'other' }))
  view.equipment.showDeployment(1)

  expect(view.command).not.toHaveBeenCalled()

  view.equipment.update(sampleState({ mode: 'map' }))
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
  await view.player.user.click(disabledButton)
})

it('clamps a pending split when the native stack shrinks and ignores out-of-range input', async () => {
  const view = mountView('en')
  const state = sampleState()

  view.equipment.update(state)
  await openArmy(view)

  const source = view.player.button(heroArmySlotName('Pikeman × 10'))

  await view.player.user.click(source)
  await view.player.user.click(screen.getByRole('checkbox', { name: /Split/u }))

  const countInput = screen.getByRole('spinbutton')

  expect(countInput.max).toBe('9')
  expect(countInput.value).toBe('5')

  await view.player.user.clear(countInput)
  await view.player.user.type(countInput, '9')
  await view.player.user.clear(countInput)
  await view.player.user.type(countInput, '0')
  source.focus()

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

  await view.player.press(heroArmySlotName('Empty slot #3'))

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
])(
  'uses the native spellbook command for $name',
  async ({ owned, turn, opens }) => {
    const view = mountView('en')
    const state = sampleState({ turn })

    state.heroWindow.owned = owned
    state.heroWindow.slots.push({ slot: 17, name: 'Spellbook', icon: 12 })
    view.equipment.update(state)
    await openWorn(view)
    await view.player.press(/Spellbook$/u)

    if (opens) {
      expect(view.command).toHaveBeenCalledExactlyOnceWith(62, 17)
    } else {
      expect(view.command).not.toHaveBeenCalled()
      expect(view.player.button('Move').disabled).toBe(true)
    }
  },
)

it.each([
  { field: 'canAssemble', action: 'Assemble' },
  { field: 'canDisassemble', action: 'Disassemble' },
])(
  'locks artifact action $field when the turn ends',
  async ({ field, action }) => {
    const view = mountView('en')
    const state = sampleState()

    state.heroWindow.slots[0][field] = true
    view.equipment.update(state)
    await view.player.press(/Ammo Cart$/u)

    expect(view.player.button(action).disabled).toBe(false)

    view.equipment.update({ ...state, turn: false })

    expect(view.player.button(action).disabled).toBe(true)

    await view.player.press(action)

    expect(view.command).not.toHaveBeenCalled()
  },
)

it('keeps the requested troop selected until the native engine confirms deployment', async () => {
  const view = mountView('en')

  view.equipment.update({ mode: 'map', turn: true })
  view.equipment.showDeployment(1)

  expect(view.command.mock.calls).toEqual([[55]])
  expect(deploymentPage()).toBeNull()

  view.equipment.update({ mode: 'dialog', turn: true })

  expect(deploymentPage()).toBeNull()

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

  const deployment = deploymentPage()

  expect(within(deployment).getByRole('combobox').value).toBe('1')
  expect(view.equipment.paint(document.createElement('canvas'))).toBe(true)

  await view.player.press('N · 4, 5')

  const confirm = view.player.button('Leave troops here')

  await view.player.user.click(confirm)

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
