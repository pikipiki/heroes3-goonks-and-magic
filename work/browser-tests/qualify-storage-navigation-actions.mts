import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

import type { Buffer } from 'node:buffer'
import type { Locator, Page } from 'playwright'

const labels = {
  toggle: /^(Menu du jeu|Game menu)$/,
  storage: /^(Stockage du jeu|Game storage)$/,
  help: /^(Où le supprimer dans les réglages \?|Where can I remove it in settings\?)$/,
  apple: /^(Aide Apple iPhone|Apple iPhone help)$/,
  back: /^(Retour|Back)$/,
  quit: /^(Quitter le jeu et gérer le stockage|Quit game and manage storage)$/,
  open: /^(Ouvrir le jeu|Open game)$/,
  clear: /^(Libérer l’espace du jeu|Free up game storage)$/,
}

async function expectStorageSizes(root: Locator): Promise<void> {
  await expect(root.getByText(/^8\s(?:kB|Ko|ko|KB|KiB)$/i)).toBeVisible()
  await expect(
    root.getByText(/^2\s(?:kB|Ko|ko|KB|KiB) · 1 (?:fichier|file)$/i),
  ).toBeVisible()
}

export async function observeStorageNavigation(
  page: Page,
  origin: string,
  reads: readonly string[],
  capture: () => Promise<Buffer>,
): Promise<Record<string, Buffer>> {
  await page.getByRole('button', { name: labels.toggle }).tap()
  const menu = page.getByRole('dialog', { name: /^(?:Heroes|Héros) Goonk$/ })
  const storage = menu.getByRole('button', { name: labels.storage })
  await expect(storage).toBeVisible()
  const menuOpen = await capture()
  await storage.tap()
  const panel = page.getByRole('dialog', { name: labels.storage })
  const help = panel.getByRole('button', { name: labels.help })
  await expectStorageSizes(panel)
  await expect.poll(() => reads).toEqual([origin + '/fixture?mobile=1'])
  await help.tap()
  const helpPanel = page.getByRole('dialog', {
    name: /^(Storage help|Aide au stockage)$/,
  })
  await expect(
    helpPanel.getByRole('link', { name: labels.apple }),
  ).toBeVisible()
  await expect(page).toHaveURL(origin + '/fixture?mobile=1')
  const helpOpen = await capture()
  await helpPanel.getByRole('button', { name: labels.back }).tap()
  await expectStorageSizes(panel)
  await expect(helpPanel).toHaveCount(0)
  await expect(help).toBeVisible()
  const storageReturned = await capture()
  await panel.getByRole('button', { name: labels.quit }).tap()
  await expect(page).toHaveURL(origin + '/storage.html')
  const standalone = page.getByRole('main')
  await expectStorageSizes(standalone)
  await expect(
    standalone.getByRole('button', { name: labels.help }),
  ).toHaveAttribute('aria-expanded', 'false')
  await expect(
    standalone.getByRole('link', { name: labels.apple }),
  ).toHaveCount(0)
  await expect(
    standalone.getByRole('link', { name: labels.open }),
  ).toHaveAttribute('href', './game.html')
  await expect(
    standalone.getByRole('button', { name: labels.clear }),
  ).toBeEnabled()
  await expect
    .poll(() => reads)
    .toEqual([
      origin + '/fixture?mobile=1',
      origin + '/fixture?mobile=1',
      origin + '/storage.html',
    ])
  return {
    'in-game-menu': menuOpen,
    'in-game-storage-help': helpOpen,
    'in-game-storage-return': storageReturned,
    'standalone-storage-start': await capture(),
  }
}
