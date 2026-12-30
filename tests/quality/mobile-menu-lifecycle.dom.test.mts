import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mts'

let environment: Awaited<ReturnType<typeof openGame>>['env']
let app: HTMLElement

beforeAll(async () => {
  const game = await openGame()

  environment = game.env
  app = game.root
})

afterAll(() => closeGame(environment))

const difficulties: () => HTMLElement[] = () =>
  within(app).queryAllByRole('radio', {
    hidden: true,
    name: /^(?:Facile|Normale|Difficile|Expert|Impossible)/u,
  })

const newGame: () => HTMLElement[] = () =>
  screen.queryAllByRole('button', { name: 'Nouvelle aventure' })

it('unmounts the scenario controls during play and rebuilds them on return', async () => {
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
    await vi.advanceTimersByTimeAsync(0)

    expect(difficulties()).toHaveLength(5)

    sendState({ mode: 'map', turn: true, day: turn }, environment)
    await vi.advanceTimersByTimeAsync(0)

    expect(difficulties()).toHaveLength(0)

    sendState({ mode: 'menu' }, environment)
    await vi.advanceTimersByTimeAsync(0)

    expect(newGame()).toHaveLength(1)
    expect(difficulties()).toHaveLength(0)
  }
})
