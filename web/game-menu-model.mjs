export const hostedTitle = 'Multijoueur sur serveur dédié'
export const pageTitles = {
  home: 'Heroes Goonk',
  'hosted-match': hostedTitle,
  settings: 'Settings',
  cheats: 'Cheat codes',
  storage: 'Game storage',
  'storage-help': 'Storage help',
  'new-game': 'New game',
}
export const blocksStorage = ({ mode }) =>
  mode === 'battle' || mode === 'dialog'
export function sendMenuCommand(action, value = 0, preview = 0) {
  window.Module?._vcmiMobileCommand?.(action, value, preview, 0, 0, 0)
}
