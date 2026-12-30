import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { sampleMapState, sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

let environment: Awaited<ReturnType<typeof openGame>>['env']
let app: HTMLElement
let player: Awaited<ReturnType<typeof openGame>>['player']
let navigation: ReturnType<typeof playerControls>
let navigationArea: HTMLElement

beforeAll(async () => {
  const game = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = game.env
  app = game.root
  player = game.player
  navigationArea = game.navigation
  navigation = playerControls(navigationArea)
})

afterAll(() => closeGame(environment))

const calendarName = /recruit/iu

const closeSheet: () => Promise<void> = () =>
  playerControls(screen.getByRole('dialog')).press('Close')

it('keeps the weekly forecast subscribed while open and restores focus on close', async () => {
  const map = { ...sampleMapState, day: 3, weeklyRecruitsReady: false }

  sendState(map, environment)

  const calendar = player.button(calendarName)
  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()
  await player.pressKey(calendar)

  expect(app.dataset.sheet).toBe('weekly-recruits')

  const body = within(screen.getByRole('dialog'))

  expect(body.getByRole('status').textContent).toBe('Loading recruits…')
  expect(command).toHaveBeenCalledExactlyOnceWith(88, 1, 0, 0, 0, 0)

  const adibou = { id: 190, key: 'goonk:adibou', name: 'Adibou', built: true }
  const town = {
    id: 12,
    name: 'Goonk',
    weeklyRecruits: [{ count: 4, growth: 1, forms: [adibou] }],
  }
  const forecast = {
    ...map,
    weeklyRecruitsReady: true,
    towns: [town],
    monsterWeekDetails: 'Next week will favor <Archangels>.',
  }

  sendState(forecast, environment)

  const table = await body.findByRole('table', { name: 'Recruits by level' })

  expect(within(table).getByRole('rowheader', { name: /Adibou/u })).toBeTruthy()
  expect(within(table).getByRole('cell', { name: '+1' })).toBeTruthy()
  expect(body.getByText('Next week will favor <Archangels>.')).toBeTruthy()

  sendState(
    {
      ...forecast,
      monsterWeekDetails: 'Monster week: Archangels.',
      towns: [
        { ...town, weeklyRecruits: [{ count: 4, growth: 2, forms: [adibou] }] },
      ],
    },
    environment,
  )

  expect(await within(table).findByRole('cell', { name: '+2' })).toBeTruthy()
  expect(body.getByText('Monster week: Archangels.')).toBeTruthy()

  await closeSheet()
  environment.runFrame(550)

  expect(app.dataset.sheet).toBeUndefined()
  expect(document.activeElement).toBe(calendar)
  expect(command.mock.calls).toEqual([
    [88, 1, 0, 0, 0, 0],
    [88, 0, 0, 0, 0, 0],
  ])
})

it('preserves the town selection sheet when the forecast shortcut is activated', async () => {
  sendState({ ...sampleMapState, day: 3 }, environment)

  const command = environment.runtime._vcmiMobileCommand
  const calendar = player.button(calendarName)

  command.mockClear()
  await navigation.choose(navigationArea, /Towns|Castles/u)

  expect(app.dataset.sheet).toBe('towns')

  const firstTown = within(screen.getByRole('dialog')).getByRole('button', {
    name: 'Steadwick',
  })

  expect(firstTown.textContent).toBe('Steadwick')

  await player.user.click(calendar)

  expect(app.dataset.sheet).toBe('towns')
  expect(firstTown.isConnected).toBe(true)
  expect(command).not.toHaveBeenCalled()

  await closeSheet()
  await player.user.click(calendar)

  expect(app.dataset.sheet).toBe('weekly-recruits')
  expect(command).toHaveBeenCalledExactlyOnceWith(88, 1, 0, 0, 0, 0)

  await closeSheet()
})
