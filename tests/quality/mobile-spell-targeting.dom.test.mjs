import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { sendState, setElementSize } from './mobile-fixtures.mjs'
import {
  closeGame,
  finishTransition,
  openGame,
} from './mobile-game-fixtures.mjs'
import {
  controlPointerCapture,
  playerControls,
  statusMatching,
  touchGestures,
} from './mobile-user-fixtures.mjs'

let environment
let app
let scene
let player
let navigation
let navigationArea

beforeAll(async () => {
  const game = await openGame({
    wide: true,
    prepare: () => (localeSession.language = 'en'),
  })

  environment = game.env
  app = game.root
  scene = game.scene
  player = game.player
  navigationArea = game.navigation
  navigation = playerControls(navigationArea)
  setElementSize(scene, 640, 320, 48, 0)
  controlPointerCapture(scene, true)
})

afterAll(() => closeGame(environment))

const confirmName = /^Cast/u

const confirm = () => player.findButton(confirmName)

const openTargets = () => navigation.choose(navigationArea, /Target/u)

const defend = () => navigation.button(/Defend$/u)

async function tapNativePosition(surface, point, source) {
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
  const position = [
    viewport.left + paintX + ((point.x - left) * paintWidth) / width,
    viewport.top + paintY + ((point.y - top) * paintHeight) / height,
  ]
  const finger = touchGestures(player.user, surface)

  await finger.press(...position)
  await finger.release(...position)
}

async function chooseTarget(name, refused) {
  const toggle = player.button('Choose target')

  setElementSize(toggle.parentElement, 240, 56, 240)
  await player.user.click(toggle)

  const options = within(await screen.findByRole('menu'))
  const invalid = options.getByRole('menuitem', { name: new RegExp(refused) })

  expect(invalid.getAttribute('aria-disabled')).toBe('true')

  await player.user.click(
    options.getByRole('menuitem', { name: new RegExp(name) }),
  )
}

it.each(['scene', 'picker'])(
  'rejects illegal spell targets and commits the legal hex once via the %s',
  async (inputMethod) => {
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
    finishTransition(environment)

    const command = environment.runtime._vcmiMobileCommand

    command.mockClear()
    await tapNativePosition(scene, illegal, environment.canvas)

    expect(command).not.toHaveBeenCalled()
    expect(
      statusMatching(app, /This spell cannot target that unit or hex\./u),
    ).toBeTruthy()

    if (inputMethod === 'picker') {
      await openTargets()

      expect(confirm().textContent).toContain('Goblin × 4')

      await player.user.click(confirm())

      expect(confirm()).toBeNull()
    } else {
      await tapNativePosition(scene, legal, environment.canvas)
    }

    await tapNativePosition(scene, legal, environment.canvas)

    expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, legal.hex, 0, 0, 0)
  },
)

it('drops a queued defence on spell cancellation timeout and lets the player retry', async () => {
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

  sendState(targeting, environment)

  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()

  await player.user.click(defend())

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 2, 0, 0, 0, 0)
  expect(defend().disabled).toBe(true)

  vi.advanceTimersByTime(4_999)

  expect(defend().disabled).toBe(true)

  vi.advanceTimersByTime(251)

  expect(defend().disabled).toBe(false)
  expect(
    statusMatching(app, /Spell cancellation was not confirmed\./u),
  ).toBeTruthy()

  sendState(acknowledged, environment)

  expect(command).toHaveBeenCalledTimes(1)

  sendState(targeting, environment)
  await player.user.click(defend())

  expect(command).toHaveBeenCalledTimes(2)
  expect(command).toHaveBeenLastCalledWith(14, 2, 0, 0, 0, 0)

  sendState(acknowledged, environment)
  sendState(acknowledged, environment)

  expect(command).toHaveBeenCalledTimes(3)
  expect(command).toHaveBeenLastCalledWith(13, 7, 2, 0, 0, 0)
})

it('drops queued waiting when the native spell receipt says the stack already waited', async () => {
  sendState({ mode: 'map', turn: true }, environment)

  const targeting = buildRichBattleState({ spellTargeting: true })

  sendState(targeting, environment)

  const command = environment.runtime._vcmiMobileCommand

  const pressWait = () => navigation.choose(navigationArea, /Wait$/u)

  const waitDisabled = async (name) => {
    await navigation.openMore(navigationArea)

    const { disabled } = screen.getByRole('menuitem', { name })

    await player.user.keyboard('{Escape}')

    return disabled
  }

  command.mockClear()

  await pressWait()

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 2, 0, 0, 0, 0)

  const receipt = { ...targeting, spellTargeting: false, canWait: false }

  sendState(receipt, environment)

  expect(command).toHaveBeenCalledTimes(1)
  expect(await waitDisabled(/waited|Wait/u)).toBe(true)

  const round = receipt.round + 1

  sendState({ ...receipt, round, canWait: true }, environment)

  expect(await waitDisabled(/Wait$/u)).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)

  await pressWait()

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

  const battlePanel = () =>
    screen
      .queryByRole('heading', { name: /^(?:Archer|Goblin)$/u })
      ?.closest('section')

  const panel = battlePanel()

  expect(panel.isConnected).toBe(true)

  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()
  await openTargets()

  expect(battlePanel()).toBeUndefined()
  expect(panel.isConnected).toBe(false)
  expect(confirm().disabled).toBe(false)
  expect(confirm().textContent).toContain('+ Spell · Ally')

  localeSession.language = 'fr'
  sendState({ ...battle, round: 2 }, environment)

  expect(player.findButton(/^Lancer.*Archer.*\+ Sort · Allié/u)).not.toBeNull()

  localeSession.language = 'en'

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

  await player.user.click(confirm())

  expect(command).not.toHaveBeenCalled()

  await chooseTarget(enemy.name, ally.name)
  await vi.waitFor(() => expect(confirm().disabled).toBe(false))
  await player.user.click(confirm())

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, enemyHex.hex, 0, 0, 0)
  expect(confirm()).toBeNull()
  expect(battlePanel()).toBe(panel)
})
