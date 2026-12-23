import { userEvent, within } from 'storybook/test'

const names = {
  back: /^(?:Back|Retour)$/u,
  cheats: /^(?:Cheat codes|Codes de triche)$/u,
  close: /^(?:Close|Fermer)$/u,
  'hosted-match':
    /^(?:Multiplayer on a dedicated server|Multijoueur sur serveur dédié)$/u,
  'manage-storage':
    /^(?:Quit game and manage storage|Quitter le jeu et gérer le stockage)$/u,
  save: /^(?:Save|Sauvegarder)$/u,
  'storage-help':
    /^(?:Where can I remove it in settings\?|Où le supprimer dans les réglages \?)$/u,
  settings: /^(?:Settings|Réglages)$/u,
  storage: /^(?:Game storage|Stockage du jeu)$/u,
}

export function menuPlayer(menu) {
  const user = userEvent.setup()
  const inDialog = () => within(menu.dialog())
  const find = (key) =>
    inDialog().queryByRole('button', { name: names[key] ?? key })
  return {
    user,
    inDialog,
    find,
    open: () => user.click(menu.toggle()),
    press: (key) =>
      user.click(inDialog().getByRole('button', { name: names[key] ?? key })),
    status: () => inDialog().getAllByRole('status').at(-1).textContent,
    title: () => inDialog().getByRole('heading', { level: 2 }).textContent,
    page: () => menu.dialog().dataset.page,
  }
}
