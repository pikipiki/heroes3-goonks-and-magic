import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { sendLateEvent } from './browser-signal-fixtures.mjs'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'

let environment
let app

beforeAll(async () => {
  const game = await openGame()
  environment = game.env
  app = game.root
})

afterAll(() => closeGame(environment))

const difficulties = () =>
  within(app).queryAllByRole('radio', {
    hidden: true,
    name: /^(?:Facile|Normale|Difficile|Expert|Impossible)/u,
  })
const nativeDifficulty = () =>
  within(app)
    .getAllByRole('combobox', { hidden: true })
    .find((field) => field.id === 'mobile-difficulty')
const newGame = () =>
  screen.queryAllByRole('button', { name: 'Nouvelle aventure' })

it('unmounts the scenario controls during play and rebuilds them on return', () => {
  const command = environment.runtime._vcmiMobileCommand
  const scenario = { index: 4, name: 'Duel', width: 144, castleChoice: true }
  const lobby = {
    mode: 'lobby',
    lobbyReady: true,
    selectedMap: scenario.name,
    maps: [scenario],
    difficulty: 1,
  }
  for (const turn of [1, 2, 3]) {
    sendState(lobby, environment)
    expect(difficulties()).toHaveLength(5)
    const difficulty = nativeDifficulty()
    expect(difficulty.isConnected).toBe(true)

    sendState({ mode: 'map', turn: true, day: turn }, environment)
    expect(difficulties()).toHaveLength(0)
    expect(difficulty.isConnected).toBe(false)
    expect(difficulty.onchange).toBeNull()
    command.mockClear()
    sendLateEvent(difficulty, 'change')
    expect(command).not.toHaveBeenCalled()

    sendState({ mode: 'menu' }, environment)
    expect(newGame()).toHaveLength(1)
    expect(difficulties()).toHaveLength(0)
  }
})
