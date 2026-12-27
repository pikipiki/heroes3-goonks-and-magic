import { screen, userEvent } from 'storybook/test'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createArmySheet } from '../../web/army-sheet.mjs'
import { orderCodes } from '../../web/engine/order-codes.mjs'

const panels = vi.hoisted(() => ({ render: vi.fn() }))

vi.mock('../../web/army-panel.mjs', () => ({ renderArmyPanel: panels.render }))

const scene = {}
const calls = []
const user = userEvent.setup()

const troop = (count) => ({ id: 1, slots: [{ id: 9, count }, null] })

beforeEach(() => {
  vi.spyOn(Date, 'now').mockImplementation(() => scene.time)
  calls.length = 0

  const record =
    (name) =>
    (...values) => {
      calls.push([name, ...values])
    }

  const sheet = document.createElement('section')
  const body = document.createElement('div')

  sheet.append(body)
  document.body.replaceChildren(sheet)
  Object.assign(scene, {
    sheet,
    body,
    time: 1000,
    canInspect: true,
    canRefresh: true,
    state: { mode: 'map', turn: true, armies: [troop(5)] },
  })
  panels.render.mockReset().mockImplementation(({ armies }) => {
    const panel = document.createElement('div')

    for (const { id: army, slots } of armies)
      for (const slot of slots.keys()) {
        const button = document.createElement('button')

        button.textContent = `Troop ${slot}`
        Object.assign(button.dataset, { army, slot })
        panel.append(button)
      }

    body.replaceChildren(panel)

    return Object.assign(panel, { refreshArmies: () => scene.canRefresh })
  })
  scene.army = createArmySheet({
    sheet,
    body,
    getState: () => scene.state,
    openSheet: record('openSheet'),
    canInspect: () => scene.canInspect,
    send: record('send'),
    notify: record('notify'),
    portrait: () => null,
    onUpgradeAll: record('upgrade'),
    onManage: record('manage'),
  })
})

afterEach(() => vi.restoreAllMocks())

const panel = () => panels.render.mock.lastCall[0]

const troopButton = (slot) =>
  screen.getByRole('button', { name: `Troop ${slot}` })

test.each([
  ['the map', { mode: 'map', turn: false }, false, true],
  ['a town', { mode: 'town', turn: true }, true, false],
  ['a visited town', { mode: 'map', turn: true, armyTownId: 3 }, true, false],
])('opens the armies from %s', (_name, state, visitor, readOnly) => {
  scene.state = state
  scene.army.open()

  expect(calls).toEqual([['openSheet', 'army', 'Organiser les armées']])
  expect(panel()).toMatchObject({
    armies: [],
    showVisitorPlaceholder: visitor,
    readOnly,
  })
})

test('sends each troop order to the engine', () => {
  scene.army.open()
  calls.length = 0

  const move = { fromArmy: 1, fromSlot: 0, toArmy: 2, toSlot: 1 }

  panel().onMove({ ...move, amount: 0 })
  panel().onMove({ ...move, amount: 4 })
  panel().onTransferAll(1, 2)
  panel().onInfo(1, 0)
  scene.canInspect = false
  panel().onInfo(1, 0)

  expect(calls).toEqual([
    ['send', orderCodes.moveTroop, 1, 0, 2, 1, 0],
    ['send', orderCodes.splitTroop, 1, 0, 2, 1, 4],
    ['send', orderCodes.swapArmies, 1, 2],
    ['send', orderCodes.inspectTroop, 1, 0],
  ])
  expect(scene.sheet.getAttribute('aria-busy')).toBe('true')
})

test('shows the moved troop as soon as the engine confirms it', () => {
  scene.army.open()
  panel().onMove({ fromArmy: 1, fromSlot: 0, toArmy: 1, toSlot: 1, amount: 0 })
  scene.army.follow(false)

  expect(scene.sheet.getAttribute('aria-busy')).toBe('true')

  scene.state = { ...scene.state, armies: [troop(4)] }
  scene.army.follow(false)

  expect(scene.sheet.getAttribute('aria-busy')).toBeNull()
  expect(document.activeElement).toBe(troopButton(1))
  expect(panels.render).toHaveBeenCalledOnce()

  scene.army.follow(false)

  expect(calls.map(([name]) => name)).toEqual(['openSheet', 'send'])
})

test('says when the engine confirmed nothing', () => {
  scene.army.open()
  panel().onTransferAll(1, 2)
  scene.time += 7999
  scene.army.follow(false)
  scene.time += 1
  scene.army.follow(false)

  expect(calls.at(-1)).toEqual([
    'notify',
    'Aucun changement confirmé. Vérifie les emplacements disponibles.',
  ])
  expect(scene.sheet.getAttribute('aria-busy')).toBeNull()
})

test('draws the armies again on a new turn and keeps the focus', async () => {
  scene.army.open()
  await user.click(troopButton(0))
  scene.body.scrollTop = 40
  scene.army.follow(true)

  expect(panels.render).toHaveBeenCalledTimes(2)
  expect(document.activeElement).toBe(troopButton(0))
  expect(scene.body.scrollTop).toBe(40)

  scene.canRefresh = false
  scene.state = { ...scene.state, armies: [troop(1), { id: 2, slots: [] }] }
  scene.army.follow(false)

  expect(panels.render).toHaveBeenCalledTimes(3)
})

test('forgets a pending order when the sheet closes', () => {
  scene.army.follow(true)
  panel().onTransferAll(1, 2)
  scene.army.forget()
  scene.time += 9000
  scene.army.follow(false)

  expect(scene.sheet.getAttribute('aria-busy')).toBeNull()
  expect(calls.map(([name]) => name)).toEqual(['send'])
})
