import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { sendState } from './mobile-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'
import { controlNetworkLimits } from './network-limit-fixture.mts'
import { creature } from './recruitment-fixtures.mts'

let environment: Awaited<ReturnType<typeof openGame>>['env']

afterEach(() => closeGame(environment))

const nest = {
  id: 150,
  key: 'goonk:dwellingLvl8',
  name: "Adibou's Nest",
  allowed: true,
  built: false,
  state: 7,
  cost: [0, 0, 0, 0, 0, 0, 100],
}
const royalNest = {
  ...nest,
  id: 151,
  key: 'goonk:dwellingUpLvl8',
  name: "Adibou's Royal Nest",
  allowed: false,
  state: 8,
  missingPrerequisites: [nest.id],
}

it('opens the required Royal Nest project from Royal Adibou in the recruitment hall', async () => {
  const limits = controlNetworkLimits()
  const { env, root, player } = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = env

  const royal = creature({
    id: 251,
    level: 7,
    rank: 1,
    name: 'Royal Adibou',
    built: false,
    count: 0,
    requiredBuildingId: royalNest.id,
  })

  sendState(
    {
      mode: 'fort',
      turn: true,
      townName: 'Goonkbourg',
      townFaction: 'goonk:goonk',
      armyTownId: 7,
      armies: [],
      resources: [0, 0, 0, 0, 0, 0, 1000],
      fortFamilies: [{ level: 7, count: 0, variants: [royal] }],
      buildings: [nest, royalNest],
    },
    environment,
  )

  expect(player.findButton('Dwelling required')).toBeNull()

  await player.press(/^How to unlock/u)

  expect(limits.map((limit) => limit.duration)).toEqual([320, 1600])

  for (const limit of limits) limit.expire()

  await vi.advanceTimersByTimeAsync(1_650)

  expect(root.dataset.sheet).toBe('build')

  const sheet = screen.getByRole('dialog')
  const project = playerControls(sheet)

  expect(sheet.dataset.buildingView).toBe('detail')
  expect(project.findButton(/^Build/u)).toBeNull()
  expect(project.findButton(/^Go to Adibou's Nest/u)).not.toBeNull()
  expect(
    environment.runtime._vcmiMobileCommand.mock.calls.map(([code]) => code),
  ).toEqual([60])
})
