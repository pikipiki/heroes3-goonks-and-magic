import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { firstPanel } from './first-panel.mjs'

const originalDecode = HTMLImageElement.prototype.decode
let armySlotMarkup
let createHeroEquipment
let equipmentSlotNames
let paintArtifactIcons

beforeAll(async () => {
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue()
  const mod = await import('../../web/hero-equipment.mjs')
  armySlotMarkup = mod.armySlotMarkup
  createHeroEquipment = mod.createHeroEquipment
  equipmentSlotNames = mod.equipmentSlotNames
  paintArtifactIcons = mod.paintArtifactIcons
})

afterAll(() => {
  HTMLImageElement.prototype.decode = originalDecode
})

afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  delete window.goonkArtifactAtlas
  delete window.goonkArtifactIds
  delete window.goonkHeroIconAtlas
  localeSession.language = 'en'
})

function setupEquipment(language = 'fr') {
  localeSession.language = language
  const root = document.createElement('main')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  const onViewChange = vi.fn()
  const notify = vi.fn()
  const onManage = vi.fn()
  const onUpgradeAll = vi.fn()
  const equipment = createHeroEquipment({
    root,
    command,
    onViewChange,
    notify,
    onManage,
    onUpgradeAll,
    portrait: () => '<span class="p"></span>',
  })
  const panel = firstPanel(equipment, root, '.hero-equipment-page', {
    mode: 'hero',
    heroWindow: {},
  })
  return {
    root,
    panel,
    equipment,
    command,
    onViewChange,
    notify,
    onManage,
    onUpgradeAll,
  }
}

it('paints artifact icons across atlas version updates and formats armySlotMarkup', () => {
  expect(equipmentSlotNames[0]).toBe('Head')
  const host = document.createElement('div')
  host.innerHTML =
    '<canvas data-artifact-icon="10"></canvas><canvas data-artifact-icon="99"></canvas>'
  paintArtifactIcons(host)

  const clearRect = vi.fn()
  const drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    clearRect,
    drawImage,
  })
  window.goonkArtifactAtlas = { width: 768, height: 768 }
  window.goonkArtifactIds = new Map([[10, 9]])
  paintArtifactIcons(host)
  paintArtifactIcons(host)
  expect(drawImage).toHaveBeenCalledTimes(1)
  window.dispatchEvent(new Event('goonk-artifacts'))
  paintArtifactIcons(host)
  expect(drawImage).toHaveBeenCalledTimes(2)

  expect(
    armySlotMarkup(0, null, { target: true, disabled: true, fr: true }),
  ).toContain('Emplacement libre #1')
  expect(armySlotMarkup(1, null, { fr: false })).toContain('Empty slot #2')
  const unitHtml = armySlotMarkup(
    2,
    {
      name: 'Archer',
      count: 12,
      shooter: true,
      attack: 6,
      defense: 3,
      damageMin: 2,
      damageMax: 3,
      health: 10,
      speed: 4,
    },
    { selected: true, target: true, extraClass: 'extra' },
  )
  expect(unitHtml).toContain('🏹')
  expect(unitHtml).toContain('selected')
})

it('waits for the native army snapshot before opening a stack’s details', () => {
  const { panel, equipment, command } = setupEquipment('en')
  const state = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 21, name: 'Orrin', owned: true },
  }
  const firstSlot = () => panel.querySelector('[data-army-slot="0"]')
  const details = () => panel.querySelector('[data-hero-army-details]')
  equipment.update({ ...state, armies: [] })
  panel.querySelector('[data-hero-tab="army"]').click()
  expect(firstSlot().getAttribute('aria-label')).toBe('Empty slot #1')
  firstSlot().click()
  expect(details().disabled).toBe(true)
  expect(command).not.toHaveBeenCalled()

  const army = {
    id: 21,
    name: 'Orrin',
    slots: [{ id: 2, name: 'Archer', count: 4 }],
  }
  equipment.update({ ...state, armies: [army] })
  expect(firstSlot().getAttribute('aria-label')).toBe('Archer × 4')
  firstSlot().click()
  expect(details().disabled).toBe(false)
  details().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(41, army.id, 0)
})

it('handles worn artifacts, assemble/disassemble, rebalance, spellbook, backpack and classic view', () => {
  const { panel, equipment, command, onViewChange, notify } =
    setupEquipment('fr')
  const baseHero = {
    id: 7,
    name: 'Orrin',
    level: 4,
    className: 'Knight',
    mana: 20,
    manaLimit: 40,
    manaIcon: 1,
    experience: 1500,
    experienceIcon: 2,
    primarySkills: [4, 3, 2, 1],
    primaryIcons: [0, 1, 2, 3],
    canRebalanceSourceArtifacts: true,
    commanderIcon: 5,
    slots: [
      {
        slot: 0,
        name: 'Helm',
        icon: 10,
        description: '{+2} Knowledge',
        canAssemble: true,
      },
      { slot: 14, name: 'Ammo Cart', icon: 11, locked: true },
      { slot: 17, name: 'Spellbook', icon: 12 },
      { slot: 9, name: 'Combo Ring', icon: 13, canDisassemble: true },
    ],
    backpack: [{ slot: 19, name: 'Boots', icon: 14, allowed: true }],
  }
  const state = { mode: 'hero', turn: true, heroWindow: baseHero, armies: [] }
  equipment.update(state)

  panel.dispatchEvent(new Event('dragstart', { cancelable: true }))
  panel.querySelector('[data-hero-slot="0"]').click()
  panel.querySelector('[data-hero-combine="0"]').click()
  expect(command).toHaveBeenCalledWith(111, 7, 0, 0)
  panel.querySelector('[data-hero-move]').click()
  expect(command).toHaveBeenCalledWith(62, 0)

  panel.querySelector('[data-hero-slot="9"]').click()
  panel.querySelector('[data-hero-combine="1"]').click()
  expect(command).toHaveBeenCalledWith(111, 7, 9, 1)

  panel.querySelector('[data-hero-slot="17"]').click()
  expect(command).toHaveBeenCalledWith(62, 17)

  const rebalance = panel.querySelector('[data-hero-source-rebalance]')
  rebalance.focus()
  rebalance.click()
  expect(command).toHaveBeenCalledWith(102, 7)
  expect(notify).toHaveBeenCalled()

  panel.querySelector('[data-hero-commander]').click()
  expect(command).toHaveBeenCalledWith(85)

  equipment.update({
    ...state,
    heroWindow: {
      ...baseHero,
      picked: { name: 'Helm' },
      slots: [{ slot: 0, name: '', allowed: true }],
      backpack: [{ slot: 19, name: '', allowed: true }],
    },
  })
  panel.querySelector('[data-hero-slot="0"]').click()
  expect(command).toHaveBeenCalledWith(62, 0)
  panel.querySelector('[data-hero-cancel]').click()
  expect(command).toHaveBeenCalledWith(64)

  panel.querySelector('[data-hero-tab="backpack"]').click()
  expect(panel.dataset.inventory).toBe('backpack')

  panel.querySelector('[data-hero-classic]').click()
  expect(onViewChange).toHaveBeenCalled()
  equipment.showMobile()
  panel.querySelector('[data-hero-close]').click()
  expect(command).toHaveBeenCalledWith(63)
})

it('renders skills, campaign/cave effects, henchman actions and paints hero/atlas canvases', () => {
  const { panel, equipment, command } = setupEquipment('en')
  const hero = {
    id: 9,
    name: 'Christian',
    portrait: { x: 10, y: 10, w: 58, h: 64 },
    commanderIcon: 4,
    specialty: {
      name: 'Ballista',
      icon: 2,
      description: '{Siege} master',
      sourceProgression: {
        warMachines: true,
        attackDefense: 5,
        damage: 10,
        healthPercent: 20,
      },
    },
    campaignEffects: [
      { kind: 4, delta: 500, remainingDays: 0, permanent: false },
      { kind: 65, delta: -200, remainingDays: 1, permanent: false },
      { kind: 4, delta: 100, remainingDays: 3, permanent: true },
    ],
    caveEffects: '{Blessed} cave',
    morale: { icon: 6, value: '+2' },
    luck: { icon: 7, value: '+1' },
    skills: [
      { name: 'Archery', mastery: 'Expert', icon: 8, description: '+50%' },
    ],
    henchman: {
      revision: 1,
      enabled: true,
      canEquipHeldBanner: true,
      name: 'Pikeman',
      level: 2,
      alive: true,
      candidates: [{ slot: 2, id: 17, name: 'Archer', available: true }],
    },
    slots: [{ slot: 0, name: 'Sword', icon: 10 }],
    backpack: [],
  }
  equipment.update({ mode: 'hero', turn: true, heroWindow: hero, armies: [] })
  panel.querySelector('[data-hero-tab="skills"]').click()
  expect(panel.textContent).toContain('Campaign effects')
  expect(panel.textContent).toContain('Ballista, tent and cart')
  expect(panel.textContent).toContain('Archery')

  const drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    clearRect: vi.fn(),
    drawImage,
  })
  window.goonkHeroIconAtlas = { width: 384, height: 384 }
  expect(equipment.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawImage).toHaveBeenCalled()

  panel.querySelector('[data-hero-tab="henchman"]').click()
  const companionCandidate = () =>
    panel.querySelector('[data-henchman-action="0"]')
  companionCandidate().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(112, 9, 0, 2, 17, 1)
  expect(companionCandidate().disabled).toBe(true)
  equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: { ...hero, id: 10, name: 'Orrin' },
    armies: [],
  })
  expect(companionCandidate().disabled).toBe(false)
  companionCandidate().click()
  expect(command).toHaveBeenLastCalledWith(112, 10, 0, 2, 17, 1)

  equipment.update({ mode: 'map' })
  expect(equipment.paint({ width: 800, height: 600 })).toBe(false)
})
