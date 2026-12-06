import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment
let app
let scene

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  app = document.querySelector('#mobile-app')
  scene = app.querySelector('#mobile-scene')
  setElementSize(app, 844, 390)
  setElementSize(scene, 640, 320, 48, 0)
  scene.setPointerCapture = vi.fn()
  scene.hasPointerCapture = vi.fn(() => true)
  scene.releasePointerCapture = vi.fn()
})

afterAll(() => {
  vi.clearAllTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

function tapNativePosition(surface, position, source) {
  const [
    canvas,
    left,
    top,
    width,
    height,
    paintX,
    paintY,
    paintWidth,
    paintHeight,
  ] = surface
    .getContext('2d')
    .drawImage.mock.calls.findLast(([canvas]) => canvas === source)
  expect(canvas).toBe(source)
  const viewport = surface.getBoundingClientRect()
  for (const type of ['pointerdown', 'pointerup']) {
    const pointer = new MouseEvent(type, {
      bubbles: true,
      clientX:
        viewport.left + paintX + ((position.x - left) * paintWidth) / width,
      clientY:
        viewport.top + paintY + ((position.y - top) * paintHeight) / height,
    })
    Object.defineProperty(pointer, 'pointerId', { value: 1 })
    surface.dispatchEvent(pointer)
  }
}

it.each(['scene', 'picker'])(
  'rejects illegal spell targets and commits the legal hex once via the %s',
  (inputMethod) => {
    sendState({ mode: 'map', turn: true }, environment)
    vi.advanceTimersByTime(1000)
    const illegal = { hex: 12, x: 220, y: 240, spellTarget: false }
    const legal = { hex: 36, x: 440, y: 240, spellTarget: true }
    const ally = {
      stackId: 1,
      id: 1,
      name: 'Archer',
      count: 10,
      x: 220,
      y: 240,
    }
    const enemy = {
      stackId: 2,
      id: 2,
      name: 'Goblin',
      count: 4,
      enemy: true,
      x: 440,
      y: 240,
    }
    sendState(
      {
        mode: 'battle',
        round: 1,
        turn: true,
        canAct: true,
        heroHasSpellbook: true,
        heroCanCast: true,
        activeStack: 1,
        activeUnit: ally,
        spellTargeting: true,
        selectedSpell: 'Projectile magique',
        battleUnits: [ally, enemy],
        battleCells: [illegal, legal],
      },
      environment,
    )
    vi.advanceTimersByTime(450)
    environment.runFrame(500)
    environment.runFrame(520)

    const command = environment.runtime._vcmiMobileCommand
    command.mockClear()
    tapNativePosition(scene, illegal, environment.canvas)
    expect(command).not.toHaveBeenCalled()
    expect(app.querySelector('.toast-mobile').textContent).toContain(
      'This spell cannot target that unit or hex.',
    )

    if (inputMethod === 'picker') {
      app.querySelector('[data-ui="targets"]').click()
      expect(app.querySelector('[data-target-select]').value).toBe('440,240')
      app.querySelector('[data-ui="target-picker-confirm"]').click()
      expect(app.querySelector('[data-ui="target-picker-confirm"]')).toBeNull()
    } else {
      tapNativePosition(scene, legal, environment.canvas)
    }
    tapNativePosition(scene, legal, environment.canvas)
    expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, legal.hex, 0, 0, 0)
  },
)

it('drops a queued defence on spell cancellation timeout and lets the player retry', () => {
  sendState({ mode: 'map', turn: true }, environment)
  const activeUnit = {
    stackId: 7,
    id: 2,
    name: 'Archer',
    count: 10,
    x: 220,
    y: 240,
  }
  const targeting = {
    mode: 'battle',
    turn: true,
    round: 2,
    canAct: true,
    activeStack: activeUnit.stackId,
    activeUnit,
    battleUnits: [activeUnit],
    spellTargeting: true,
  }
  const acknowledged = { ...targeting, spellTargeting: false }
  const defend = () => app.querySelector('[data-ui=defend]')
  sendState(targeting, environment)
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()

  defend().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 2, 0, 0, 0, 0)
  expect(defend().disabled).toBe(true)
  vi.advanceTimersByTime(4_999)
  expect(defend().disabled).toBe(true)
  vi.advanceTimersByTime(251)
  expect(defend().disabled).toBe(false)
  expect(app.querySelector('.toast-mobile').textContent).toContain(
    'Spell cancellation was not confirmed.',
  )

  sendState(acknowledged, environment)
  expect(command).toHaveBeenCalledTimes(1)
  sendState(targeting, environment)
  defend().click()
  expect(command).toHaveBeenCalledTimes(2)
  expect(command).toHaveBeenLastCalledWith(14, 2, 0, 0, 0, 0)

  sendState(acknowledged, environment)
  sendState(acknowledged, environment)
  expect(command).toHaveBeenCalledTimes(3)
  expect(command).toHaveBeenLastCalledWith(13, 7, 2, 0, 0, 0)
})

it('drops queued waiting when the native spell receipt says the stack already waited', () => {
  sendState({ mode: 'map', turn: true }, environment)
  const targeting = buildRichBattleState({ spellTargeting: true })
  sendState(targeting, environment)
  const command = environment.runtime._vcmiMobileCommand
  const wait = () => app.querySelector('[data-ui="wait"]')
  command.mockClear()

  wait().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 2, 0, 0, 0, 0)
  const receipt = { ...targeting, spellTargeting: false, canWait: false }
  sendState(receipt, environment)
  expect(command).toHaveBeenCalledTimes(1)
  expect(wait().disabled).toBe(true)

  const round = receipt.round + 1
  sendState({ ...receipt, round, canWait: true }, environment)
  expect(wait().disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
  wait().click()
  expect(command).toHaveBeenNthCalledWith(
    2,
    12,
    receipt.activeStack,
    round,
    0,
    0,
    0,
  )
})

it('blocks a stale spell target and accepts a new legal target from the picker', async () => {
  sendState({ mode: 'map', turn: true }, environment)
  vi.advanceTimersByTime(1000)
  const ally = { stackId: 7, id: 2, name: 'Archer', count: 10, x: 220, y: 240 }
  const enemy = {
    stackId: 8,
    id: 3,
    name: 'Goblin',
    count: 4,
    enemy: true,
    x: 440,
    y: 240,
  }
  const allyHex = { hex: 12, x: ally.x, y: ally.y, spellTarget: true }
  const enemyHex = { hex: 36, x: enemy.x, y: enemy.y, spellTarget: false }
  const battle = {
    mode: 'battle',
    round: 1,
    turn: true,
    canAct: true,
    heroHasSpellbook: true,
    heroCanCast: true,
    activeStack: ally.stackId,
    activeUnit: ally,
    spellTargeting: true,
    selectedSpell: 'Dissipation',
    battleUnits: [ally, enemy],
    battleCells: [allyHex, enemyHex],
  }
  sendState(battle, environment)
  const panel = app.querySelector('.battle-panel')
  const confirm = () => app.querySelector('[data-ui="target-picker-confirm"]')
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  app.querySelector('[data-ui="targets"]').click()
  expect(panel.isConnected).toBe(false)
  expect(confirm().disabled).toBe(false)

  sendState(
    {
      ...battle,
      battleCells: [
        { ...allyHex, spellTarget: false },
        { ...enemyHex, spellTarget: true },
      ],
    },
    environment,
  )
  expect(confirm().disabled).toBe(true)
  confirm().click()
  expect(command).not.toHaveBeenCalled()

  const toggle = app.querySelector(
    '.target-picker-split .ui-split-button__toggle',
  )
  setElementSize(toggle.parentElement, 240, 56, 240)
  toggle.click()
  const options = await vi.waitFor(() => {
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    return [...document.querySelectorAll('.MuiMenu-root [role="menuitem"]')]
  })
  const invalid = options.find((option) =>
    option.textContent.includes(ally.name),
  )
  const valid = options.find((option) =>
    option.textContent.includes(enemy.name),
  )
  expect(invalid.getAttribute('aria-disabled')).toBe('true')
  valid.click()
  await vi.waitFor(() => expect(confirm().disabled).toBe(false))
  confirm().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, enemyHex.hex, 0, 0, 0)
  expect(confirm()).toBeNull()
  expect(app.querySelector('.battle-panel')).toBe(panel)
})
