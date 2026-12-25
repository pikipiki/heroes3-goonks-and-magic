import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { ROOT } from '../../generated/web/asset-cache.mjs'
import { markStorageFailed } from '../../generated/web/game-storage.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'

const WORKER = '../../work/vcmi-wasm/lib/html5/opfs-worker.js'
const HELP = 'Où le supprimer dans les réglages ?'
const CLEAR = 'Libérer l’espace du jeu'
const CONFIRM = 'Oui, supprimer les fichiers du jeu'
const CANCEL = 'Annuler'

const SAVES = { [`${ROOT}/Saves/one.vsgm1`]: { length: 1024 } }
const GAME = { [`${ROOT}/Data/H3.lod`]: { length: 4096 }, ...SAVES }

type LockAction = (lock: object | null) => unknown

const opfsList = vi.fn()
const opfsUnlink = vi.fn()
const opfsFlush = vi.fn()
const lockStorage = vi.fn()

function grantLock(
  _name: string,
  _options: LockOptions,
  action: LockAction,
): unknown {
  return action({})
}

function refuseLock(
  _name: string,
  _options: LockOptions,
  action: LockAction,
): unknown {
  return action(null)
}

async function openPage(): Promise<void> {
  await import('../../generated/web/storage-page.mjs')
}

beforeEach(() => {
  const page = document.createElement('main')

  page.id = 'storage-manager'
  document.body.append(page)
  setLanguage('fr')
  opfsList.mockReset().mockResolvedValue(GAME)
  opfsUnlink.mockReset().mockResolvedValue(undefined)
  opfsFlush.mockReset().mockResolvedValue(undefined)
  lockStorage.mockReset().mockImplementation(grantLock)
  vi.stubGlobal('caches', { keys: vi.fn().mockResolvedValue([]) })
  vi.stubGlobal('navigator', {
    language: 'fr',
    locks: { request: lockStorage },
  })
  vi.resetModules()
  vi.doMock(WORKER, () => ({ opfsList, opfsUnlink, opfsFlush }))

  return async () => {
    const { disposeMaterialRoot } = await import('../../web/ui/mui-runtime.mjs')

    disposeMaterialRoot(page, false)
    page.remove()
    vi.doUnmock(WORKER)
    vi.unstubAllGlobals()
    localStorage.clear()
    sessionStorage.clear()
  }
})

it('opens and closes the browser help under its button', async () => {
  const user = userEvent.setup()

  await openPage()

  const help = screen.getByRole('button', { name: HELP })

  expect(help.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByRole('link', { name: /Apple/u })).toBeNull()

  await user.click(help)

  expect(screen.getByRole('link', { name: /Apple/u })).toBeTruthy()
  expect(help.getAttribute('aria-expanded')).toBe('true')
  expect(help.getAttribute('aria-controls')).toBe('storage-browser-help')

  await user.click(help)

  expect(screen.queryByRole('link', { name: /Apple/u })).toBeNull()
  expect(help.hasAttribute('aria-controls')).toBe(false)
})

it('measures the files and returns to the game', async () => {
  await openPage()

  expect(await screen.findByText('4 Ko')).toBeTruthy()
  expect(screen.getByText(/^1 Ko · 1 fichier$/u)).toBeTruthy()
  expect(
    screen.getByRole('link', { name: 'Ouvrir le jeu' }).getAttribute('href'),
  ).toBe('./game.html')
})

it('asks again before deleting and gives the focus back when cancelled', async () => {
  const user = userEvent.setup()

  await openPage()
  await screen.findByText('4 Ko')
  await user.click(screen.getByRole('button', { name: CLEAR }))

  expect(screen.queryByRole('button', { name: CLEAR })).toBeNull()

  await user.tab()
  await user.keyboard('{Enter}')

  expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull()

  await user.keyboard('{Enter}')

  expect(screen.getByRole('button', { name: CONFIRM })).toBeTruthy()
  expect(opfsUnlink).not.toHaveBeenCalled()
})

it('deletes the game files once and keeps the saved games', async () => {
  const user = userEvent.setup()

  markStorageFailed(localStorage, sessionStorage)
  await openPage()

  expect(
    await screen.findByText(/^Le mode temporaire en mémoire/u),
  ).toBeTruthy()

  opfsUnlink.mockImplementation(() => {
    opfsList.mockResolvedValue(SAVES)

    return Promise.resolve()
  })
  await user.click(screen.getByRole('button', { name: CLEAR }))
  await user.dblClick(screen.getByRole('button', { name: CONFIRM }))

  expect(await screen.findByText(/^4 Ko de données supprimées/u)).toBeTruthy()
  expect(await screen.findByText('0 Ko')).toBeTruthy()
  expect(opfsUnlink.mock.calls).toEqual([[ROOT, 'Data/H3.lod']])
  expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull()
  expect(screen.getByRole('button', { name: CLEAR })).toHaveProperty(
    'disabled',
    true,
  )
})

it('shows the progress and blocks both answers while it deletes', async () => {
  const user = userEvent.setup()
  const { promise, resolve } = Promise.withResolvers<undefined>()

  opfsFlush.mockReturnValue(promise)
  await openPage()
  await screen.findByText('4 Ko')
  await user.click(screen.getByRole('button', { name: CLEAR }))
  await user.click(screen.getByRole('button', { name: CONFIRM }))

  expect(
    await screen.findByText('Suppression des fichiers du jeu… 1 / 1'),
  ).toBeTruthy()
  expect(screen.getByRole('button', { name: CONFIRM })).toHaveProperty(
    'disabled',
    true,
  )
  expect(screen.getByRole('button', { name: CANCEL })).toHaveProperty(
    'disabled',
    true,
  )

  resolve(undefined)

  expect(await screen.findByText(/^4 Ko de données supprimées/u)).toBeTruthy()
})

it('explains a refusal and accepts a second try', async () => {
  const user = userEvent.setup()

  opfsUnlink.mockRejectedValueOnce('disque retiré')
  await openPage()
  await screen.findByText('4 Ko')
  await user.click(screen.getByRole('button', { name: CLEAR }))
  await user.click(screen.getByRole('button', { name: CONFIRM }))

  expect(await screen.findByText('disque retiré')).toBeTruthy()

  lockStorage.mockImplementationOnce(refuseLock)
  await user.click(screen.getByRole('button', { name: CONFIRM }))

  expect(
    await screen.findByText(/^Ferme les autres onglets Heroes Goonk/u),
  ).toBeTruthy()

  await user.click(screen.getByRole('button', { name: CONFIRM }))

  expect(await screen.findByText(/^4 Ko de données supprimées/u)).toBeTruthy()
})

it('sends the player to the browser settings when the storage is closed', async () => {
  opfsList.mockRejectedValue(new Error('storage offline'))
  await openPage()

  expect(
    await screen.findByText(/^Le stockage du jeu est indisponible/u),
  ).toBeTruthy()
  expect(screen.getByRole('button', { name: CLEAR })).toHaveProperty(
    'disabled',
    true,
  )
  expect(screen.getAllByText('Calcul en cours…')).toHaveLength(2)
})
