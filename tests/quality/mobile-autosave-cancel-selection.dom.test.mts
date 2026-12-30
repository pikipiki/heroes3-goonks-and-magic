import { required } from '../../src/browser/required-value.mts'
import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mts'
import { gameShell, playerControls } from './mobile-user-fixtures.mts'

let environment: ReturnType<typeof installMobileEnv>
let root
let player: ReturnType<typeof playerControls>
const autosave = {
  index: 2,
  name: 'goonk-auto',
  file: 'saves/goonk-auto.vsgm1',
}
const manual = { index: 3, name: 'Duel', file: 'saves/duel.vsgm1' }
const list = {
  mode: 'load',
  lobbyReady: true,
  maps: [autosave, manual],
  selectedIndex: autosave.index,
  selectedMap: autosave.name,
}

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  root = gameShell()
  player = playerControls(root)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const saveCard = () => player.button(/(?:Choose save ›|Please wait…)$/u)

const start = () => player.button('Load game')

const removeAction = () => player.findButton('Delete autosave')

async function show(state: object) {
  sendState(state, environment)
  await vi.advanceTimersByTimeAsync(0)
}

async function chooseSave(name: RegExp) {
  await player.user.click(saveCard())
  await player.user.click(
    within(screen.getByRole('dialog')).getByRole('button', { name }),
  )
}

it('waits for the selected manual save before enabling a load', async () => {
  const command = environment.runtime._vcmiMobileCommand

  await show({ mode: 'load', lobbyReady: true })

  expect(saveCard().disabled).toBe(true)
  expect(start().disabled).toBe(true)
  expect(removeAction()).toBeNull()

  await show(list)

  expect(saveCard().disabled).toBe(false)

  const removeSave = removeAction()

  if (removeSave === null) {
    throw new Error('Expected fixture value')
  }

  expect(removeSave.disabled).toBe(false)

  command.mockClear()

  await chooseSave(/Duel/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(27, manual.index, 0, 0, 0, 0)

  if (removeSave === null) {
    throw new Error('Expected fixture value')
  }

  expect(removeSave.isConnected).toBe(false)

  await show(list)

  expect(removeAction()).toBeNull()
  expect(saveCard().textContent).toContain('Selecting scenario…')
  expect(start().disabled).toBe(true)

  await show({ ...list, selectedIndex: manual.index, selectedMap: manual.name })

  expect(removeAction()).toBeNull()
  expect(start().disabled).toBe(false)
  expect(start().textContent).toBe('Load game')
  expect(command).toHaveBeenCalledTimes(1)

  await chooseSave(/goonk-auto/u)

  expect(removeAction()).toBeNull()
  expect(start().disabled).toBe(true)

  await show(list)

  const resumedAction = removeAction()

  if (resumedAction === null) {
    throw new Error('Expected fixture value')
  }

  expect(resumedAction.disabled).toBe(false)
  expect(resumedAction).not.toBe(removeSave)
  expect(start().disabled).toBe(false)
  expect(command.mock.lastCall).toEqual([27, autosave.index, 0, 0, 0, 0])
})

it('preserves the manual save selection when cancelling an older autosave prompt', async () => {
  const unlink = vi.fn()

  environment.runtime.FS = { unlink }
  await show(list)

  const removeSave = removeAction()

  if (removeSave === null) {
    throw new Error('Expected fixture value')
  }

  await player.user.click(removeSave)

  await show({ ...list, selectedIndex: manual.index, selectedMap: manual.name })

  if (removeSave === null) {
    throw new Error('Expected fixture value')
  }

  expect(removeSave.isConnected).toBe(false)

  const focus = vi.spyOn(removeSave, 'focus')

  const dialog = () => screen.queryByRole('dialog')

  await player.user.click(
    within(required(dialog(), 'cancel dialog')).getByRole('button', {
      name: 'Cancel',
    }),
  )
  await vi.advanceTimersByTimeAsync(500)

  expect(dialog()).toBeNull()
  expect(focus).not.toHaveBeenCalledWith({ preventScroll: true })
  expect(document.activeElement).not.toBe(removeSave)
  expect(unlink).not.toHaveBeenCalled()
  expect(saveCard().textContent).toContain('Duel')
  expect(start().disabled).toBe(false)
})
