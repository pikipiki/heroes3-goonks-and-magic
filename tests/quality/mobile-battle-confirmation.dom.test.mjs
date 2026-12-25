import { screen } from 'storybook/test'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { setBattleOneClick } from '../../web/battle-preferences.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  battlePlayer,
  captureTouches,
  mobileScene,
  mobileShell,
} from './battle-player-fixtures.mjs'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

const actor = { stackId: 7, id: 1, name: 'Archer', count: 10, x: 124, y: 238 }
const destination = { hex: 56, x: 256, y: 238, reachable: true }
const battle = {
  mode: 'battle',
  turn: true,
  round: 1,
  canAct: true,
  activeStack: actor.stackId,
  activeUnit: actor,
  battleUnits: [actor],
}

let environment
let root
let player

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  root = mobileShell()
  captureTouches(mobileScene())
  player = battlePlayer()
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

beforeEach(() => {
  localeSession.language = 'fr'
  vi.advanceTimersByTime(1000)
})

it.each(['portrait', 'landscape'])(
  'sends a single native move when the player confirms a preview in %s',
  async (orientation) => {
    const surface = openBattleSurface(environment, root, orientation, {
      ...battle,
      battleCells: [{ ...destination, actionLabel: 'Move' }],
    })
    const command = environment.runtime._vcmiMobileCommand
    const move = player.action

    expect(move().disabled).toBe(true)

    tapBattleCell(environment, surface, destination)

    expect(
      environment.runtime._vcmiMobilePointer,
    ).toHaveBeenCalledExactlyOnceWith(destination.x, destination.y, 0)
    expect(move().disabled).toBe(false)
    expect(command).not.toHaveBeenCalled()

    await player.user.click(move())

    expect(move().disabled).toBe(true)

    await player.user.click(move())

    expect(command).toHaveBeenCalledExactlyOnceWith(
      14,
      4,
      destination.hex,
      0,
      0,
      0,
    )
  },
)

it.each(['portrait', 'landscape'])(
  'places a troop through the tactical control in %s',
  async (orientation) => {
    const surface = openBattleSurface(environment, root, orientation, {
      ...battle,
      round: 0,
      tacticsMode: true,
      canEndTactics: true,
      battleCells: [destination],
    })
    const pointer = environment.runtime._vcmiMobilePointer
    const command = environment.runtime._vcmiMobileCommand

    const place = () => player.button('✓ Placer')

    expect(place().disabled).toBe(true)

    tapBattleCell(environment, surface, destination)

    expect(pointer).toHaveBeenCalledExactlyOnceWith(
      destination.x,
      destination.y,
      0,
    )
    expect(place().disabled).toBe(false)

    await player.user.click(place())
    await player.user.click(place())

    expect(pointer.mock.calls).toEqual([
      [destination.x, destination.y, 0],
      [destination.x, destination.y, 1],
    ])
    expect(command).not.toHaveBeenCalled()
  },
)

it('selects only the player’s own stack during tactical deployment', () => {
  const enemy = { stackId: 8, x: 432, y: 238, name: 'Pikeman', enemy: true }
  const surface = openBattleSurface(environment, root, 'landscape', {
    ...battle,
    round: 0,
    tacticsMode: true,
    canEndTactics: true,
    battleUnits: [actor, enemy],
  })
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  tapBattleCell(environment, surface, enemy)

  expect(pointer).not.toHaveBeenCalled()

  tapBattleCell(environment, surface, actor)

  expect(pointer).toHaveBeenCalledExactlyOnceWith(actor.x, actor.y, 1)
  expect(command).not.toHaveBeenCalled()
})

it.each(['portrait', 'landscape'])(
  'moves immediately only to a reachable cell in %s with one-click movement',
  async (orientation) => {
    setBattleOneClick(true)

    try {
      const blocked = { hex: 58, x: 344, y: 238, reachable: false }
      const surface = openBattleSurface(environment, root, orientation, {
        ...battle,
        battleCells: [{ ...destination, actionLabel: 'Move' }, blocked],
      })
      const command = environment.runtime._vcmiMobileCommand
      const pointer = environment.runtime._vcmiMobilePointer

      tapBattleCell(environment, surface, blocked)

      expect(command).not.toHaveBeenCalled()
      expect(pointer).not.toHaveBeenCalled()
      expect(screen.getByText(/hors de portée ou bloquée/u).role).toBe('status')

      tapBattleCell(environment, surface, destination)
      tapBattleCell(environment, surface, destination)

      expect(command).toHaveBeenCalledExactlyOnceWith(
        14,
        4,
        destination.hex,
        0,
        0,
        0,
      )
      expect(pointer).not.toHaveBeenCalled()
    } finally {
      setBattleOneClick(false)
    }
  },
)

it.each([
  ['fr', true, 'Choisis une section de rempart marquée en rouge'],
  ['en', true, 'Choose a red wall target'],
  ['fr', false, 'Choisis un ennemi ou un rempart marqué en rouge'],
  ['en', false, 'Choose an enemy or a red wall target'],
])(
  'uses the wall targets supplied by the engine in %s, catapult %s',
  async (language, catapult, hint) => {
    localeSession.language = language

    const activeUnit = catapult ? { ...actor, key: 'core:catapult' } : actor
    const enemy = {
      stackId: 8,
      id: 2,
      name: 'Pikeman',
      count: 15,
      enemy: true,
      x: 420,
      y: 238,
    }
    const wall = {
      hex: 64,
      x: 608,
      y: 238,
      siegeTarget: true,
      actionLabel: 'Attack',
    }

    openBattleSurface(environment, root, 'landscape', {
      ...battle,
      activeUnit,
      battleUnits: [activeUnit, enemy],
      battleCells: [wall],
    })

    expect(screen.getByText(new RegExp(hint, 'u'))).toBeTruthy()

    await player.pressMore(/^(?:Cibles|Targets)$/u)
    await player.press(/^(?:Ennemis|Enemies)$/u)

    const choices = await player.openChoices()

    expect(choices).toHaveLength(catapult ? 1 : 2)
    expect(
      choices.some((choice) => choice.textContent.includes('Pikeman')),
    ).toBe(!catapult)

    await player.user.click(
      choices.find((choice) => choice.textContent.includes('Wall section 1')),
    )
    await vi.advanceTimersByTimeAsync(220)

    const confirm = player.targetConfirmation()

    expect(confirm.textContent).toMatch(/^◎.*Wall section 1/u)
    expect(environment.runtime._vcmiMobileCommand).not.toHaveBeenCalled()

    await player.user.click(confirm)

    expect(
      environment.runtime._vcmiMobileCommand,
    ).toHaveBeenCalledExactlyOnceWith(14, 4, wall.hex, 0, 0, 0)
  },
)

it.each([
  ['fr', 'Attente de ton prochain tour'],
  ['en', 'Waiting for your next turn'],
])(
  'waits for the native actor after stopping auto combat in %s',
  async (language, waitingHint) => {
    localeSession.language = language

    const ready = {
      ...battle,
      autoCombat: false,
      manualControl: true,
      canAutoCombat: true,
    }
    const waiting = { ...ready, canAct: false, canAutoCombat: false }

    openBattleSurface(environment, root, 'landscape', {
      ...waiting,
      canQueueAutoCombat: true,
    })

    const auto = () =>
      screen.getByRole('button', {
        name: /^(?:Activer|Arrêter) l’autocombat$|^(?:Start|Stop) auto combat$/u,
      })

    const waitDisabled = async () => {
      const { disabled } = await player.openMore(/^(?:Attendre|Wait)$/u)

      await player.user.keyboard('{Escape}')

      return disabled
    }

    const command = environment.runtime._vcmiMobileCommand

    await player.user.click(auto())
    await player.user.click(auto())

    expect(command).not.toHaveBeenCalled()
    expect(auto().getAttribute('aria-busy')).toBe('true')
    expect(
      screen.getByText(/Autocombat dès que ta troupe peut jouer/u),
    ).toBeTruthy()

    sendState(ready, environment)

    expect(command).toHaveBeenCalledExactlyOnceWith(44, 1, 0, 0, 0, 0)

    sendState({ ...ready, autoCombat: true }, environment)

    expect(auto().getAttribute('aria-busy')).toBe('false')
    expect(auto().getAttribute('aria-pressed')).toBe('true')

    await player.user.click(auto())

    expect(command).toHaveBeenLastCalledWith(44, 0, 0, 0, 0, 0)

    sendState({ ...ready, manualControl: false, canAct: false }, environment)

    expect(auto().getAttribute('aria-busy')).toBe('false')
    expect(screen.getByText(new RegExp(waitingHint, 'u'))).toBeTruthy()
    expect(await waitDisabled()).toBe(true)

    sendState(ready, environment)

    expect(await waitDisabled()).toBe(false)
    expect(command).toHaveBeenCalledTimes(2)
  },
)

it('refuses an unreachable enemy before submitting a valid attack', () => {
  const enemy = {
    stackId: 8,
    name: 'Pikeman',
    count: 10,
    x: 344,
    y: 238,
    enemy: true,
  }
  const waitingBattle = {
    ...battle,
    battleUnits: [actor, { ...enemy, canShootAt: false, canMeleeAt: false }],
  }
  const surface = openBattleSurface(
    environment,
    root,
    'landscape',
    waitingBattle,
  )
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  tapBattleCell(environment, surface, enemy)

  expect(screen.getByText(/Target out of range/u).role).toBe('status')
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  const enemyCell = { hex: 58, x: enemy.x, y: enemy.y, actionLabel: 'Attack' }

  sendState(
    {
      ...waitingBattle,
      battleUnits: [actor, { ...enemy, canMeleeAt: true }],
      battleCells: [enemyCell],
    },
    environment,
  )
  environment.runFrame(550)
  tapBattleCell(environment, surface, enemy)

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, enemyCell.hex, 0, 0, 0)
})
