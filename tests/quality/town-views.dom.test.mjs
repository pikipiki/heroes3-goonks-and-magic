import { it, expect, vi, afterEach } from 'vitest'

vi.hoisted(() => {
  if (
    typeof HTMLImageElement !== 'undefined' &&
    !HTMLImageElement.prototype.decode
  ) {
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  }
})

import { isNativeFort, createNativeFort } from '../../web/town-recruitment.mjs'
import { createTownServices } from '../../web/town-services.mjs'
import { createMaterialSelects } from '../../web/material-select.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  delete window.goonkHeroIconAtlas
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('paints native fort cards, skips offscreen boxes and dispatches clicks when active', () => {
  expect(isNativeFort({ mode: 'map' })).toBe(false)
  expect(
    isNativeFort({
      mode: 'dialog',
      dialogKind: 'fort',
      fortAreas: [{ x: 10, y: 20, w: 80, h: 60 }],
    }),
  ).toBe(true)

  const root = document.createElement('div')
  const play = document.createElement('div')
  play.className = 'mobile-play'
  root.append(play)
  document.body.append(root)

  let currentState = {
    mode: 'dialog',
    dialogKind: 'fort',
    turn: true,
    fortAreas: [
      { x: 10, y: 20, w: 80, h: 60 },
      { x: 100, y: 20, w: 80, h: 60 },
    ],
  }
  const pointerCalls = []
  const fort = createNativeFort({
    root,
    getState: () => currentState,
    pointer: (...args) => pointerCalls.push(args),
  })

  const drawCalls = []
  vi.stubGlobal('innerHeight', 500)
  vi.stubGlobal('devicePixelRatio', 2)
  const origCreate = document.createElement.bind(document)
  vi.spyOn(document, 'createElement').mockImplementation((tag) => {
    const node = origCreate(tag)
    if (tag === 'canvas') {
      node.getContext = () => ({
        clearRect: vi.fn(),
        drawImage: (...args) => drawCalls.push(args),
      })
    }
    return node
  })

  expect(fort.paint({ width: 800, height: 600 })).toBe(true)
  const cards = [...play.querySelectorAll('.native-fort-card')]
  expect(cards).toHaveLength(2)
  Object.defineProperty(
    cards[0].querySelector('canvas'),
    'getBoundingClientRect',
    {
      value: () => ({ top: 10, bottom: 90, width: 80, height: 60 }),
    },
  )
  Object.defineProperty(
    cards[1].querySelector('canvas'),
    'getBoundingClientRect',
    {
      value: () => ({ top: -100, bottom: -10, width: 80, height: 60 }),
    },
  )
  vi.stubGlobal('devicePixelRatio', 0)
  expect(fort.paint({ width: 800, height: 600 })).toBe(true)
  expect(fort.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(2)

  cards[0].click()
  expect(pointerCalls).toEqual([[{ x: 50, y: 50 }, 1]])

  currentState = {
    ...currentState,
    fortAreas: [{ x: 10, y: 20, w: 80, h: 60 }],
  }
  cards[1].click()
  expect(pointerCalls).toHaveLength(1)

  currentState = { ...currentState, turn: false }
  cards[0].click()
  expect(pointerCalls).toHaveLength(1)

  currentState = { mode: 'town', turn: true }
  expect(fort.paint({ width: 800, height: 600 })).toBe(false)
  expect(fort.paint({ width: 800, height: 600 })).toBe(false)
  expect(root.dataset.nativeFort).toBeUndefined()
})

it('mounts the native fort only during its dialog and releases its canvas on exit', () => {
  const { root, play } = createPlayRoot()
  const source = { width: 800, height: 600 }
  const pointer = vi.fn()
  const town = { mode: 'town', turn: true }
  const firstArea = { x: 10, y: 20, w: 80, h: 60 }
  const secondArea = { x: 100, y: 120, w: 80, h: 60 }
  const active = { mode: 'dialog', dialogKind: 'fort', turn: true }
  let currentState = town
  const fort = createNativeFort({ root, getState: () => currentState, pointer })
  expect(fort.paint(source)).toBe(false)
  expect(play.querySelector('.native-fort')).toBeNull()

  currentState = { ...active, fortAreas: [firstArea] }
  expect(fort.paint(source)).toBe(true)
  const firstCard = play.querySelector('.native-fort-card')
  const firstCanvas = firstCard.querySelector('canvas')
  firstCard.click()
  expect(pointer).toHaveBeenLastCalledWith({ x: 50, y: 50 }, 1)

  currentState = town
  expect(fort.paint(source)).toBe(false)
  expect(play.querySelector('.native-fort')).toBeNull()
  expect(firstCanvas.width).toBe(0)
  expect(firstCanvas.height).toBe(0)

  currentState = { ...active, fortAreas: [secondArea] }
  expect(fort.paint(source)).toBe(true)
  expect(play.querySelectorAll('.native-fort')).toHaveLength(1)
  const secondCard = play.querySelector('.native-fort-card')
  expect(secondCard).not.toBe(firstCard)
  secondCard.click()
  expect(pointer).toHaveBeenCalledTimes(2)
  expect(pointer).toHaveBeenLastCalledWith({ x: 140, y: 150 }, 1)
})

function createPlayRoot() {
  const root = document.createElement('div')
  root.id = 'mobile-app'
  const play = document.createElement('div')
  play.className = 'mobile-play'
  root.append(play)
  document.body.append(root)
  return { root, play }
}

const smithState = {
  mode: 'dialog',
  dialogKind: 'blacksmith',
  blacksmith: {
    unit: { name: 'Ballista & <Bolt>' },
    cost: 2500,
    canBuy: true,
    preview: { x: 10, y: 20, w: 100, h: 80 },
  },
}

it('renders blacksmith and thieves guild town services and paints previews', () => {
  const { root, play } = createPlayRoot()

  let now = 100
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  const commands = []
  const services = createTownServices({
    root,
    command: (...args) => commands.push(args),
  })

  services.update({ mode: 'town' })
  expect(services.paint({ width: 800, height: 600 })).toBe(false)

  services.update(smithState)
  services.update(smithState)
  const panel = play.querySelector('.town-service')
  const drawCalls = []
  const canvas = panel.querySelector('canvas')
  canvas.getContext = () => ({ drawImage: (...args) => drawCalls.push(args) })
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(0)

  now = 250
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(1)

  panel.querySelector('[data-service-buy]').click()
  expect(commands.at(-1)).toEqual([1])
  panel.querySelector('[data-service-back]').click()
  expect(commands.at(-1)).toEqual([0])

  services.update({
    mode: 'dialog',
    dialogKind: 'blacksmith',
    blacksmith: { canBuy: false, alreadyOwned: true },
  })
  expect(panel.textContent).toContain('already owns')
  panel.querySelector('[data-service-buy]').click()
  panel.querySelector('h3').click()
  services.update({
    mode: 'dialog',
    dialogKind: 'blacksmith',
    blacksmith: { canBuy: false, alreadyOwned: false },
  })
  expect(panel.textContent).toContain('visiting hero')
  now = 500
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(1)
  const extraBtn = document.createElement('button')
  panel.append(extraBtn)
  extraBtn.click()
  services.update({
    mode: 'dialog',
    dialogKind: 'thieves-guild',
    thievesGuild: {
      rankCount: 1,
      rows: [{ label: 'Towns', entries: [{ player: 0, text: '1', icon: 2 }] }],
    },
  })
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  const iconCanvas = document.createElement('canvas')
  iconCanvas.dataset.guildIcon = '9'
  const iconDraws = []
  iconCanvas.getContext = () => ({
    clearRect: vi.fn(),
    drawImage: (...args) => iconDraws.push(args),
  })
  panel.append(iconCanvas)
  window.goonkHeroIconAtlas = { width: 384, height: 384 }
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(iconDraws).toHaveLength(1)

  const backBtn = document.createElement('button')
  backBtn.setAttribute('data-service-back', '')
  panel.append(backBtn)
  backBtn.click()
  expect(commands.at(-1)).toEqual([1])
})

it('syncs, dispatches change and disposes MUI selects cleanly', async () => {
  const root = document.createElement('div')
  const label = document.createElement('label')
  label.textContent = 'Difficulty'
  const select = document.createElement('select')
  select.name = 'difficulty'
  select.dataset.uiMenuDirection = 'up'
  const group = document.createElement('optgroup')
  group.disabled = true
  const disabledOpt = document.createElement('option')
  disabledOpt.value = 'hard'
  disabledOpt.textContent = 'Hard'
  group.append(disabledOpt)
  const easyOpt = document.createElement('option')
  easyOpt.value = 'easy'
  easyOpt.textContent = 'Easy'
  const hiddenOpt = document.createElement('option')
  hiddenOpt.value = 'hidden'
  hiddenOpt.hidden = true
  select.append(easyOpt, group, hiddenOpt)
  label.append(select)

  const listbox = document.createElement('select')
  listbox.size = 3
  const plainSelect = document.createElement('select')
  const optA = document.createElement('option')
  optA.value = 'a'
  optA.textContent = 'Alpha'
  const optB = document.createElement('option')
  optB.value = 'b'
  optB.textContent = 'Beta'
  plainSelect.append(optA, optB)
  root.append(label, listbox, plainSelect)
  document.body.append(root)

  const selects = createMaterialSelects(root)
  selects.update()
  selects.update()
  expect(root.querySelectorAll('.material-select-host')).toHaveLength(2)
  selects.close()

  const events = []
  plainSelect.addEventListener('change', () => events.push(plainSelect.value))
  const combobox =
    plainSelect.nextElementSibling.querySelector('[role=combobox]')
  combobox.dispatchEvent(
    new MouseEvent('mousedown', { bubbles: true, button: 0 }),
  )
  await Promise.resolve()
  plainSelect.value = 'b'
  const betaNoop = [...document.querySelectorAll('[role=option]')].find(
    (item) => item.textContent === 'Beta',
  )
  betaNoop.click()
  await Promise.resolve()
  expect(events).toEqual([])

  plainSelect.value = 'a'
  combobox.dispatchEvent(
    new MouseEvent('mousedown', { bubbles: true, button: 0 }),
  )
  await Promise.resolve()
  const betaItem = [...document.querySelectorAll('[role=option]')].find(
    (item) => item.textContent === 'Beta',
  )
  betaItem.click()
  await Promise.resolve()
  expect(events).toContain('b')

  document.body.append(select)
  plainSelect.remove()
  selects.update()
  expect(root.querySelectorAll('.material-select-host')).toHaveLength(1)
  root.append(select)
  selects.update()
  select.remove()
  selects.update()
  expect(root.querySelectorAll('.material-select-host')).toHaveLength(0)
})
