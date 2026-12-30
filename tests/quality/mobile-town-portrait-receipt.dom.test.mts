import { screen, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mts'
import {
  gameScene,
  gameShell,
  playerControls,
} from './mobile-user-fixtures.mts'
import { controlNetworkLimits } from './network-limit-fixture.mts'
import { sampleTownState } from './town-building-menu-fixtures.mjs'
import { FakeImage, loadAll } from './town-portrait-fixtures.mjs'

declare const window: {
  readonly goonkMobileState: {
    readonly buildings?: unknown
  }
}

let environment: ReturnType<typeof installMobileEnv> | undefined

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
  FakeImage.all = []
})

it('releases the new building focus after opening that building in the town portrait', async () => {
  vi.useFakeTimers()

  const limits = controlNetworkLimits()

  environment = installMobileEnv()
  vi.stubGlobal('Image', FakeImage)
  await import('../../web/mobile.mjs')

  const application = gameShell()
  const player = playerControls(application)

  setElementSize(application, 390, 844)
  setElementSize(gameScene(application), 390, 620, 48, 0)

  const guild = {
    id: 1,
    key: 'core:mageGuild1',
    name: 'Guilde des mages',
    allowed: true,
    built: false,
    state: 0,
    cost: [0, 0, 0, 0, 0, 0, 2000],
  }
  const town = sampleTownState({
    openTownHall: true,
    buildings: [guild],
  })

  sendState({ ...town, openTownHall: false }, environment)
  await loadAll()
  await vi.advanceTimersByTimeAsync(450)
  environment.runFrame(450)

  expect(application.dataset.sheet).toBeUndefined()

  await player.press('Construire')
  await loadAll()

  for (const limit of limits.splice(0)) limit.expire()

  await vi.advanceTimersByTimeAsync(1600)

  expect(application.dataset.sheet).toBe('build')

  await player.press(/^Guilde des mages/u)
  await player.user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Construire',
    }),
  )

  const command = environment.runtime._vcmiMobileCommand

  expect(command).toHaveBeenLastCalledWith(8, 1, 0, 0, 0, 0)

  sendState({ ...town, openTownHall: false }, environment)

  expect(application.dataset.sheet).toBe('build')
  expect(screen.queryByText(/^New building:/u)).toBeNull()

  const commandCount = command.mock.calls.length

  sendState({ ...town, buildings: undefined }, environment)

  expect(window.goonkMobileState.buildings).toBeUndefined()
  expect(application.dataset.sheet).toBe('build')
  expect(screen.queryByText(/^New building:/u)).toBeNull()
  expect(command).toHaveBeenCalledTimes(commandCount)

  const builtTown = {
    ...town,
    buildings: [{ ...guild, allowed: false, built: true, state: 2 }],
  }

  sendState(builtTown, environment)
  await loadAll()
  await vi.advanceTimersByTimeAsync(450)
  environment.runFrame(2050)
  environment.runFrame(2070)

  expect(application.dataset.townLayout).toBe('portrait')
  expect(application.dataset.sheet).toBeUndefined()

  await player.press(/Guilde des mages/u)

  expect(command).toHaveBeenLastCalledWith(39, 1, 0, 0, 0, 0)

  sendState(builtTown, environment)

  for (const limit of limits.splice(0)) limit.expire()

  await vi.advanceTimersByTimeAsync(1600)

  expect(application.dataset.sheet).toBe('build')
})
