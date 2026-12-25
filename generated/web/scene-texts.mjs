const gameName = 'Heroes Goonk'
const screenNames = new Map([
  ['menu', 'Le royaume des Goonks'],
  ['lobby', 'Préparer la partie'],
  ['dialog', 'Votre décision'],
  ['hero-exchange', 'Échange entre héros'],
])
const hints = {
  fr: {
    waiting: 'Tour adverse en cours…',
    path: (days) =>
      `Trajet choisi${days}. Touche à nouveau la même destination pour partir.`,
    day: 'jour(s)',
    exchange: 'Utilise Échanger pour transférer des objets ou des troupes.',
    preview:
      'Touche une case pour voir le trajet, puis la même case pour partir.',
    move: 'Touche une case pour y déplacer le héros. Ouvre tes châteaux avec Villes.',
    scene: 'Pince pour zoomer. Glisse pour atteindre les commandes.',
  },
  en: {
    waiting: 'Enemy turn in progress…',
    path: (days) =>
      `Path selected${days}. Tap the same destination again to move.`,
    day: 'day(s)',
    exchange: 'Use Exchange to transfer items or troops.',
    preview: 'Tap a hex to preview the path, then tap it again to move.',
    move: 'Tap a hex to move your hero there. Open your castles with Towns.',
    scene: 'Pinch to zoom. Drag to reach controls.',
  },
}
const second = 1000
const secondsPerMinute = 60
function modeTitle(state) {
  if (state.mode === 'battle' && state.autoCombat) return 'Autocombat'
  if (state.mode === 'recruit')
    return `Recruter ${state.recruitUnit?.name || ''}`
  return undefined
}
export function sceneTitle(state) {
  const creature =
    state.mode === 'creature' ? state.creatureUnit?.name : undefined
  return (
    creature ||
    state.dialogTitle ||
    modeTitle(state) ||
    state.townName ||
    state.activeUnit?.name ||
    state.heroName ||
    screenNames.get(state.mode) ||
    gameName
  )
}
export function turnCountdown(state) {
  if (state.mode !== 'map' || state.turnRemainingMs === undefined) return ''
  const seconds = Math.ceil(Math.max(0, state.turnRemainingMs) / second)
  const minutes = Math.floor(seconds / secondsPerMinute)
  const rest = String(seconds % secondsPerMinute).padStart(2, '0')
  return `${minutes}:${rest} · `
}
export function sceneHint(state, { language, twoClicks }) {
  const texts = hints[language]
  if (state.mode !== 'map') return texts.scene
  if (!state.turn) return texts.waiting
  if (state.hasPath)
    return texts.path(
      state.pathTurns ? ` · ${state.pathTurns} ${texts.day}` : '',
    )
  if (state.exchangePartners?.length) return texts.exchange
  return twoClicks ? texts.preview : texts.move
}
