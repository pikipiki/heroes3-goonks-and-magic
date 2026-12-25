export const CLOSED_MENU = {
  open: false,
  page: 'home',
  returnedFrom: null,
  game: {},
  status: null,
  autosave: null,
  saving: false,
  saveRequested: false,
  leaving: false,
  storage: { phase: 'measuring' },
}
const STORAGE_BLOCKING_MODES = ['battle', 'dialog']
export function newsOf(news) {
  return { news, detail: '' }
}
export function blocksStorage({ mode }) {
  return STORAGE_BLOCKING_MODES.includes(mode)
}
