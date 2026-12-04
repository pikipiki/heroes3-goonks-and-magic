import { expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'

const back = (menu) =>
  menu.dialog().querySelector('footer [data-menu="back"]').click()

it('ignores a storage failure reported after leaving the storage page', async () => {
  let reject
  const storageList = vi.fn(
    () =>
      new Promise((resolve, fail) => {
        reject = fail
      }),
  )
  const menu = await mountGameMenu({ storageList })
  menu.sendState({ mode: 'map', day: 1 })
  menu.toggle().click()
  menu.action('storage').click()
  back(menu)
  reject(new Error('offline'))
  await vi.waitFor(() => expect(storageList).toHaveBeenCalled())
  await Promise.resolve()
  expect(menu.dialog().dataset.page).toBe('home')
  expect(menu.dialog().textContent).not.toContain('Mesure indisponible')
})

it('returns home when the open menu is toggled from the new game prompt', async () => {
  const menu = await mountGameMenu()
  menu.sendState({ mode: 'map', day: 1 })
  menu.toggle().click()
  menu.action('new-game').click()
  expect(menu.dialog().dataset.page).toBe('new-game')
  menu.toggle().click()
  expect(menu.dialog().open).toBe(true)
  expect(menu.dialog().dataset.page).toBe('home')
  menu.action('settings').click()
  expect(menu.dialog().dataset.page).toBe('settings')
  expect(menu.action('sound')).not.toBeNull()
})

it('keeps the mute chosen while the audio resume is still pending', async () => {
  let finishResume
  const resumed = new Promise((resolve) => {
    finishResume = resolve
  })
  const audioContext = { state: 'suspended', resume: () => resumed }
  const menu = await mountGameMenu({
    language: 'fr',
    engine: { SDL2: { audioContext } },
  })
  menu.sendState({ mode: 'map', audioMuted: true })
  menu.sendState({ mode: 'map', audioMuted: true })
  menu.toggle().click()
  menu.action('settings').click()
  menu.action('sound').click()
  menu.sendState({ mode: 'map', audioMuted: false })
  menu.action('sound').click()
  const status = menu.dialog().querySelector('.game-menu-status')
  expect(status.textContent).toBe('Musique et effets coupés.')
  audioContext.state = 'running'
  finishResume()
  for (let tick = 0; tick < 30; tick++) await Promise.resolve()
  expect(menu.command.mock.calls).toEqual([
    [28, 0, 0, 0, 0, 0],
    [28, 1, 0, 0, 0, 0],
  ])
  expect(menu.command).not.toHaveBeenCalledWith(28, 0, 1, 0, 0, 0)
  expect(status.textContent).toBe('Musique et effets coupés.')
})
