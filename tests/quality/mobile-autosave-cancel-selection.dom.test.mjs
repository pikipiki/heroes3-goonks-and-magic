import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'
import { gameShell, playerControls } from './mobile-user-fixtures.mjs'

let environment
let root
let player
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
const savedGames = () => within(root).getByRole('combobox', { name: 'Carte' })
const start = () => player.button('Load game')
const removeAction = () =>
  player.findButton('Supprimer la sauvegarde automatique')

async function chooseSave(name) {
  await player.user.click(saveCard())
  await player.user.click(
    within(screen.getByRole('dialog')).getByRole('button', { name }),
  )
}

it('waits for the selected manual save before enabling a load', async () => {
  const command = environment.runtime._vcmiMobileCommand
  sendState({ mode: 'load', lobbyReady: true }, environment)
  expect(saveCard().disabled).toBe(true)
  expect(within(savedGames()).queryAllByRole('option')).toHaveLength(0)
  expect(start().disabled).toBe(true)
  expect(removeAction()).toBeNull()

  sendState(list, environment)
  expect(saveCard().disabled).toBe(false)
  const removeSave = removeAction()
  expect(removeSave.disabled).toBe(false)
  command.mockClear()

  await chooseSave(/Duel/u)
  expect(command).toHaveBeenCalledExactlyOnceWith(27, manual.index, 0, 0, 0, 0)
  expect(removeSave.isConnected).toBe(false)
  sendState(list, environment)
  expect(removeAction()).toBeNull()
  expect(savedGames().textContent).toBe('Duel')
  expect(start().disabled).toBe(true)

  sendState(
    { ...list, selectedIndex: manual.index, selectedMap: manual.name },
    environment,
  )
  expect(removeAction()).toBeNull()
  expect(start().disabled).toBe(false)
  expect(start().textContent).toBe('Load game')
  expect(command).toHaveBeenCalledTimes(1)

  await chooseSave(/goonk-auto/u)
  expect(removeAction()).toBeNull()
  expect(start().disabled).toBe(true)
  sendState(list, environment)
  const resumedAction = removeAction()
  expect(resumedAction.disabled).toBe(false)
  expect(resumedAction).not.toBe(removeSave)
  expect(start().disabled).toBe(false)
  expect(command.mock.lastCall).toEqual([27, autosave.index, 0, 0, 0, 0])
})

it('preserves the manual save selection when cancelling an older autosave prompt', async () => {
  const unlink = vi.fn()
  environment.runtime.FS = { unlink }
  sendState(list, environment)
  const removeSave = removeAction()
  await player.user.click(removeSave)
  expect(removeSave.disabled).toBe(true)

  sendState(
    { ...list, selectedIndex: manual.index, selectedMap: manual.name },
    environment,
  )
  expect(removeSave.isConnected).toBe(false)
  const focus = vi.spyOn(removeSave, 'focus')
  const dialog = () => screen.queryByRole('dialog')
  await player.user.click(
    within(dialog()).getByRole('button', { name: 'Cancel' }),
  )
  await vi.advanceTimersByTimeAsync(500)

  expect(dialog()).toBeNull()
  expect(focus).not.toHaveBeenCalledWith({ preventScroll: true })
  expect(document.activeElement).not.toBe(removeSave)
  expect(unlink).not.toHaveBeenCalled()
  expect(savedGames().textContent).toBe('Duel')
  expect(start().disabled).toBe(false)
})
