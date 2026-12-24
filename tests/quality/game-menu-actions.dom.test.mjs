import { expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'
import { menuPlayer } from './game-menu-pages-fixtures.mjs'

function pressed(dataset) {
  const button = document.createElement('button')
  Object.assign(button.dataset, dataset)
  return button
}

it.each([
  ['an unknown cheat code', { cheat: '99' }],
  ['the storage page during combat', { menu: 'manage-storage' }],
  ['an unknown command', { menu: 'unknown' }],
])('ignores %s', async (reason, dataset) => {
  const { createMenuActions } = await import('../../web/game-menu-actions.mjs')
  const assign = vi.fn()
  const command = vi.fn()
  vi.stubGlobal('Module', { _vcmiMobileCommand: command })
  vi.stubGlobal('location', Object.assign(new URL(location.href), { assign }))
  const status = document.createElement('p')
  const activate = createMenuActions({
    status,
    pages: {},
    getState: () => ({ mode: 'battle' }),
  })
  activate(pressed(dataset))
  expect(assign).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
  expect(status.textContent).toBe('')
})

it('keeps the new game prompt usable until the engine can receive it', async () => {
  const menu = await mountGameMenu({
    engine: { _vcmiMobileCommand: undefined },
  })
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'map', day: 1 })
  await player.open()
  await player.press(/^(?:New game|Nouvelle partie)$/u)
  const confirm = /menu principal$|main menu$/iu
  await player.press(confirm)
  expect(player.find(confirm).disabled).toBe(false)
  window.Module._vcmiMobileCommand = menu.command
  menu.sendState({ mode: 'map' })
  await player.press(confirm)
  expect(menu.command).not.toHaveBeenCalled()
  menu.sendState({ mode: 'map', day: 1 })
  await player.press(confirm)
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(71, 0, 0, 0, 0, 0)
})

it('starts with sound when the browser refuses the saved choice', async () => {
  const { getItem } = Storage.prototype
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (key) {
    if (key === 'heroes-goonk.audio-muted') throw new Error('denied')
    return getItem.call(this, key)
  })
  const menu = await mountGameMenu()
  menu.sendState({ mode: 'map' })
  expect(window.goonkGameMenuState.muted).toBe(false)
  expect(menu.command).not.toHaveBeenCalled()
})
