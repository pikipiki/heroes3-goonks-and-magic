import { mountPreparedFixture } from './native-material-fixtures.mts'
import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createCampaignSetup } from '../../web/campaign-setup.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { createOnlineLobby } from '../../web/online-lobby.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { playerControls } from './mobile-user-fixtures.mts'

import { required } from '../../src/browser/required-value.mts'

let root: HTMLElement
let command: Parameters<typeof createCampaignSetup>[0]['command']
let player: ReturnType<typeof playerControls>

beforeEach(() => {
  localeSession.language = 'en'
  root = document.createElement('main')
  root.innerHTML =
    '<div class="mobile-play"></div><nav class="mobile-nav"><button>Map</button></nav>'
  document.body.append(root)
  command = vi.fn<Parameters<typeof createCampaignSetup>[0]['command']>()
  player = playerControls(root)
})

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const campaign = {
  mode: 'campaign-scenario',
  campaignScenario: {
    name: 'Long Live the Queen',
    selected: 0,
    scenarioName: 'Homecoming',
    scenarioDescription: '',
    difficulty: 1,
    canStart: true,
    scenarios: [{ id: 0, name: 'Homecoming', available: true }],
    bonuses: [],
  },
}

it('opens a campaign ready to start again after leaving it', async () => {
  const setup = createCampaignSetup({ root, command })

  setup.update(campaign)

  const start = () => player.button('Start scenario')

  const oldStart = start()

  await player.user.click(oldStart)

  expect(command).toHaveBeenCalledExactlyOnceWith(67)
  expect(player.button('Starting scenario…').disabled).toBe(true)

  setup.update({ mode: 'menu' })
  setup.update(campaign)

  expect(start().disabled).toBe(false)
})

it('ignores a press that reaches a campaign panel already closed', async () => {
  const setup = createCampaignSetup({ root, command })

  setup.update(campaign)

  const start = player.button('Start scenario')

  setup.update({ mode: 'menu' })

  const heard = vi.fn()

  start.addEventListener('click', heard)
  await player.user.click(start)

  expect(heard).toHaveBeenCalledOnce()
  expect(command).not.toHaveBeenCalled()
})

it('clears the adventure buttons at once and after a late refresh', async () => {
  const setup = createCampaignSetup({ root, command })

  setup.update(campaign)

  const navigation = screen.getByRole('navigation')

  expect(navigation.childElementCount).toBe(0)

  mountPreparedFixture(navigation, '<button>Map</button>', { stable: true })

  expect(navigation.childElementCount).toBe(1)

  await Promise.resolve()

  expect(navigation.childElementCount).toBe(0)
})

it('returns to the same place after the classic view, then to the top of a new page', async () => {
  vi.stubGlobal('Module', { _vcmiOnlineRoomAction: vi.fn() })

  const lobby = createOnlineLobby(root, command, vi.fn(), vi.fn())
  const browser = { mode: 'online-lobby', onlinePage: 'browser' }

  const list = () => screen.getByRole('region').children.item(1)

  lobby.update(browser)
  required(list(), 'lobby list').scrollTop = 64
  await player.choose(screen.getByRole('region'), 'Classic view')

  expect(screen.queryByRole('region')).toBeNull()

  lobby.show()

  const restoredList = list()

  if (restoredList === null) {
    throw new Error('Missing lobby list')
  }

  expect(restoredList.scrollTop).toBe(64)

  lobby.update({ ...browser, onlinePage: 'create' })

  const creationList = list()

  if (creationList === null) {
    throw new Error('Missing lobby list')
  }

  expect(creationList.scrollTop).toBe(0)
})
