import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mts'
import {
  chooseOption,
  materialField,
  playerControls,
} from './mobile-user-fixtures.mts'

let env: Awaited<ReturnType<typeof openGame>>['env']
let player: Awaited<ReturnType<typeof openGame>>['player']
let navigation: ReturnType<typeof playerControls>

beforeAll(async () => {
  const game = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  env = game.env
  player = game.player
  navigation = playerControls(game.navigation)
})

afterAll(() => closeGame(env))

const commander: () => HTMLElement | null = () =>
  screen.queryByRole('heading', { name: 'Commander' })

it('routes commander choices and closing to the native engine across view changes', async () => {
  const command = env.runtime._vcmiMobileCommand
  const pointer = env.runtime._vcmiMobilePointer
  const state = {
    mode: 'dialog',
    dialogKind: 'commander',
    windowToken: 10,
    dialogPresentation: {
      title: 'Commander',
      choices: [
        { label: 'Attack', description: 'More attack', inspectable: true },
        {
          label: 'Speed',
          selectable: true,
          rect: { x: 10, y: 20, w: 31, h: 11 },
        },
      ],
    },
  }

  sendState(state, env)

  expect(commander()).not.toBeNull()

  command.mockClear()
  pointer.mockClear()

  await chooseOption(await materialField(/skill|Commander/iu), 'Speed')

  expect(pointer).toHaveBeenCalledExactlyOnceWith(26, 26, 1)
  expect(command).not.toHaveBeenCalled()

  await player.press(/Classic/u)

  expect(commander()).toBeNull()

  await navigation.press('Mobile view')

  expect(commander()).not.toBeNull()

  await player.press(/^(?:OK|Close|Confirm)/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(43, 0, 0, 0, 0, 0)
})

it('closes the classic commander with the mobile back command only once', async () => {
  const command = env.runtime._vcmiMobileCommand

  sendState({ mode: 'map', turn: true }, env)
  sendState(
    {
      mode: 'dialog',
      dialogKind: 'commander',
      dialogPresentation: { title: 'Commander', choices: [] },
    },
    env,
  )
  await player.press(/Classic/u)

  const classicBack = navigation.button(/Back/u)

  expect(classicBack.disabled).toBe(false)

  command.mockClear()
  await navigation.user.click(classicBack)

  expect(command).toHaveBeenCalledExactlyOnceWith(43, 0, 0, 0, 0, 0)

  sendState({ mode: 'hero', turn: true, heroWindow: { id: 8 } }, env)

  expect(classicBack.isConnected).toBe(false)
})
