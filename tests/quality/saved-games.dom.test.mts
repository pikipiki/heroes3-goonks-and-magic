import { screen, waitFor, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createSavedGames } from '../../generated/web/saved-games.mjs'
import { disposeMaterialRoot } from '../../web/ui/mui-runtime.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'
import type { SavedGamesScreen } from '../../src/browser/saved-games.types.mjs'

const SAVES = {
  lobbyReady: true,
  maps: [
    { index: 0, name: 'Castle' },
    { index: 1, name: 'Duel', file: 'Saves/Goonk-auto.vsgm1' },
  ],
  selectedIndex: 0,
  selectedMap: 'Castle',
}

const menu = document.createElement('nav')
const view = within(menu)
const send = vi.fn()
const deleteAutosave = vi.fn()

function openSaves(): SavedGamesScreen {
  return createSavedGames({ root: document.body, menu, send, deleteAutosave })
}

async function press(name: RegExp | string): Promise<void> {
  await setupUser().click(screen.getByRole('button', { name }))
}

beforeEach(() => {
  setLanguage('en')
  document.body.replaceChildren(menu)
})

afterEach(() => {
  disposeMaterialRoot(menu, false)
  delete menu.dataset['kind']
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('holds the screen until the engine confirms the chosen save', async () => {
  const savedGames = openSaves()

  savedGames.update(SAVES)
  await press(/^Saved adventure/u)
  await press('Duel')

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.chooseSave, 1)

  const card = await view.findByRole('region', { busy: true })

  await waitFor(() => expect(document.activeElement).toBe(card))

  savedGames.update(SAVES)

  expect(await view.findByText('Selecting your scenario…')).toBeTruthy()

  savedGames.update({ ...SAVES, selectedIndex: 1, selectedMap: 'Duel' })

  expect(await view.findByText(/Ready to play/u)).toBeTruthy()
})

it('forgets an unanswered choice when the screen opens again', async () => {
  const savedGames = openSaves()

  savedGames.update(SAVES)
  await press(/^Saved adventure/u)
  await press('Duel')

  menu.dataset['kind'] = 'menu'
  savedGames.update(SAVES)

  expect(await view.findByText(/Ready to play/u)).toBeTruthy()
})

it('keeps the last list when the engine sends something else', () => {
  const savedGames = openSaves()

  savedGames.update(SAVES)
  vi.stubGlobal('reportError', vi.fn())
  savedGames.update({ ...SAVES, maps: 'none' })

  expect(view.getByText(/Ready to play/u)).toBeTruthy()
})

it('opens the list again after the autosave is deleted', async () => {
  const replace = vi.fn()

  vi.stubGlobal('location', { href: 'https://goonk.test/?mobile=1', replace })
  deleteAutosave.mockResolvedValue(undefined)
  openSaves().update({ ...SAVES, selectedIndex: 1, selectedMap: 'Duel' })
  await press('Delete autosave')
  await press('Delete')

  expect(deleteAutosave).toHaveBeenCalledOnce()
  expect(replace).toHaveBeenCalledExactlyOnceWith(
    'https://goonk.test/?mobile=1&choose-save=1',
  )
})
