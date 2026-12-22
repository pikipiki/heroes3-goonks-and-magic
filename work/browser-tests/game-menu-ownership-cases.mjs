import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

const label = {
  toggle: /^(Game menu|Menu du jeu)$/,
  home: /^(Heroes Goonk|Héros Goonk)$/,
  settings: /^(Settings|Réglages)$/,
  cheats: /^(Cheat codes|Codes de triche)$/,
  storage: /^(Game storage|Stockage du jeu)$/,
  save: /^(Save|Sauvegarder)$/,
  newGame: /^(New game|Nouvelle partie)$/,
  back: /^(Back|Retour)$/,
  close: /^(Close|Fermer)$/,
  storageHelp:
    /^(Where can I remove it in settings\?|Où le supprimer dans les réglages \?)$/,
  storageHelpDialog: /^(Storage help|Aide au stockage)$/,
  hostedSwitch: /^(Multiplayer|Multijoueur)$/,
  dedicated: /^(Dedicated server|Serveur dédié)$/,
  hosted: /^(Multiplayer on a dedicated server|Multijoueur sur serveur dédié)$/,
  openGame: /^(Join with a code|Rejoindre avec un code)$/,
}
const button = (parent, name) =>
  parent.getByRole('button', { name, exact: true })
const dialog = (page, name) => page.getByRole('dialog', { name, exact: true })

export async function playInGame(page, capture) {
  const toggle = button(page, label.toggle)
  await toggle.tap()
  const home = dialog(page, label.home)
  await expect(button(home, label.save)).toBeEnabled()
  await expect(button(home, label.newGame)).toBeEnabled()
  const inGame = await capture()

  await button(home, label.settings).tap()
  const settings = dialog(page, label.settings)
  const settingsHeading = settings.getByRole('heading', {
    name: /^(Map movement|Déplacements sur la carte)$/,
  })
  await expect(settingsHeading).toBeVisible()
  await expect(button(settings, label.save)).toHaveCount(0)
  const preferences = await capture()
  await button(settings, label.back).tap()

  await button(home, label.cheats).tap()
  const cheatDialog = dialog(page, label.cheats)
  await expect(cheatDialog.getByText('Sylvia', { exact: true })).toBeVisible()
  await expect(button(cheatDialog, label.back)).toHaveCount(0)
  const cheats = await capture()
  await button(cheatDialog, label.close).tap()
  await expect(toggle).toBeFocused()

  await toggle.tap()
  await button(home, label.storage).tap()
  const storage = dialog(page, label.storage)
  const sizes = storage.getByText(/^8\s(?:kB|Ko|ko|KB|KiB)$/i)
  await expect(sizes).toBeVisible()
  const storageOverview = await capture()
  await button(storage, label.storageHelp).tap()
  const help = dialog(page, label.storageHelpDialog)
  await expect(help).toBeVisible()
  const storageHelp = await capture()
  await button(help, label.back).tap()
  await expect(sizes).toBeVisible()
  await button(storage, label.back).tap()
  await expect(home).toBeVisible()
  return { inGame, preferences, cheats, storageOverview, storageHelp }
}

export async function playMainMenu(page, capture) {
  const toggle = button(page, label.toggle)
  await toggle.tap()
  const home = dialog(page, label.home)
  await expect(button(home, label.save)).toHaveCount(0)
  await expect(button(home, label.newGame)).toHaveCount(0)
  await expect(button(home, label.cheats)).toHaveCount(0)
  const mainMenu = await capture()
  await button(home, label.close).tap()
  await expect(toggle).toBeFocused()
  await button(page, label.hostedSwitch).press('Enter')
  await button(page, label.dedicated).press('Enter')
  const hosted = dialog(page, label.hosted)
  await expect(button(hosted, label.openGame)).toBeVisible()
  const hostedOverview = await capture()
  return { mainMenu, hostedOverview }
}
