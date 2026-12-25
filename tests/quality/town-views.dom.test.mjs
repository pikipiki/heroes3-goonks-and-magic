import { screen, userEvent, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'

vi.hoisted(() => {
  if (
    typeof HTMLImageElement !== 'undefined' &&
    !HTMLImageElement.prototype.decode
  ) {
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  }
})

import './cloneable-event-fixtures.mjs'
import { isNativeFort, createNativeFort } from '../../web/town-recruitment.mjs'
import { createMaterialSelects } from '../../web/material-select.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const fortCards = () =>
  screen.queryAllByRole('button', {
    name: /^Recruter les créatures du niveau/u,
  })

const listField = () =>
  screen
    .queryAllByRole('combobox')
    .filter((field) => !(field instanceof HTMLSelectElement))

function trackCanvases() {
  const canvases = []
  const create = document.createElement.bind(document)

  vi.spyOn(document, 'createElement').mockImplementation((tag) => {
    const node = create(tag)

    if (tag === 'canvas') canvases.push(node)

    return node
  })

  return canvases
}

it('paints native fort cards, skips offscreen boxes and dispatches clicks when active', async () => {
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

  const canvases = trackCanvases()

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    clearRect: vi.fn(),
    drawImage: (...args) => drawCalls.push(args),
  })

  expect(fort.paint({ width: 800, height: 600 })).toBe(true)

  const cards = fortCards()

  expect(cards).toHaveLength(2)
  expect(cards.map((card, index) => card.contains(canvases[index]))).toEqual([
    true,
    true,
  ])

  canvases[0].getBoundingClientRect = () => ({
    top: 10,
    bottom: 90,
    width: 80,
    height: 60,
  })
  canvases[1].getBoundingClientRect = () => ({
    top: -100,
    bottom: -10,
    width: 80,
    height: 60,
  })
  vi.stubGlobal('devicePixelRatio', 0)

  expect(fort.paint({ width: 800, height: 600 })).toBe(true)
  expect(fort.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(2)

  await userEvent.click(cards[0])

  expect(pointerCalls).toEqual([[{ x: 50, y: 50 }, 1]])

  currentState = {
    ...currentState,
    fortAreas: [{ x: 10, y: 20, w: 80, h: 60 }],
  }
  await userEvent.click(cards[1])

  expect(pointerCalls).toHaveLength(1)

  currentState = { ...currentState, turn: false }
  await userEvent.click(cards[0])

  expect(pointerCalls).toHaveLength(1)

  currentState = { mode: 'town', turn: true }

  expect(fort.paint({ width: 800, height: 600 })).toBe(false)
  expect(fort.paint({ width: 800, height: 600 })).toBe(false)
  expect(root.dataset.nativeFort).toBeUndefined()
})

it('mounts the native fort only during its dialog and releases its canvas on exit', async () => {
  const { root, play } = createPlayRoot()
  const canvases = trackCanvases()
  const source = { width: 800, height: 600 }
  const pointer = vi.fn()
  const town = { mode: 'town', turn: true }
  const firstArea = { x: 10, y: 20, w: 80, h: 60 }
  const secondArea = { x: 100, y: 120, w: 80, h: 60 }
  const active = { mode: 'dialog', dialogKind: 'fort', turn: true }
  let currentState = town
  const fort = createNativeFort({ root, getState: () => currentState, pointer })

  expect(fort.paint(source)).toBe(false)
  expect(play.childElementCount).toBe(0)

  currentState = { ...active, fortAreas: [firstArea] }

  expect(fort.paint(source)).toBe(true)

  const [firstCard] = fortCards()
  const [firstCanvas] = canvases

  expect(firstCard.contains(firstCanvas)).toBe(true)

  await userEvent.click(firstCard)

  expect(pointer).toHaveBeenLastCalledWith({ x: 50, y: 50 }, 1)

  currentState = town

  expect(fort.paint(source)).toBe(false)
  expect(play.childElementCount).toBe(0)
  expect(firstCanvas.width).toBe(0)
  expect(firstCanvas.height).toBe(0)

  currentState = { ...active, fortAreas: [secondArea] }

  expect(fort.paint(source)).toBe(true)
  expect(play.childElementCount).toBe(1)
  expect(fortCards()).toHaveLength(1)

  const [secondCard] = fortCards()

  expect(secondCard).not.toBe(firstCard)

  await userEvent.click(secondCard)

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

  const materialHosts = () =>
    [root, label]
      .flatMap((area) => [...area.children])
      .filter((child) => child.classList.contains('material-select-host'))

  const selects = createMaterialSelects(root)

  selects.update()
  selects.update()

  expect(listField()).toHaveLength(2)
  expect(materialHosts()).toHaveLength(2)

  selects.close()

  const events = []

  plainSelect.addEventListener('change', () => events.push(plainSelect.value))

  const combobox = within(plainSelect.nextElementSibling).getByRole('combobox')

  await userEvent.click(combobox)

  const unchanged = await screen.findByRole('option', { name: 'Beta' })

  plainSelect.value = 'b'
  await userEvent.click(unchanged)

  expect(events).toEqual([])

  plainSelect.value = 'a'
  await userEvent.click(combobox)
  await userEvent.click(await screen.findByRole('option', { name: 'Beta' }))

  expect(events).toEqual(['b'])

  document.body.append(select)
  plainSelect.remove()
  selects.update()

  expect(listField()).toHaveLength(1)
  expect(materialHosts()).toHaveLength(1)

  root.append(select)
  selects.update()
  select.remove()
  selects.update()

  expect(listField()).toHaveLength(0)
  expect(materialHosts()).toHaveLength(0)
})
