import {
  clearSelection,
  isTroop,
  itemAt,
  selectedLimit,
  showsTroops,
} from './exchange-data.mjs'
import { translate } from './exchange-slot-markup.mjs'
export function panelLabel(screen) {
  return screen.session.troopsOnly
    ? translate(screen, 'Répartir les troupes', 'Arrange army')
    : translate(screen, 'Échange entre héros', 'Hero exchange')
}
function heroName(screen, { name }, side) {
  const { garrison, joining, troopsOnly } = screen.session
  if (!troopsOnly || side !== 0 || garrison) return name
  return joining
    ? translate(screen, 'Créatures à accueillir', 'Joining creatures')
    : translate(screen, 'Créatures proposées', 'Available creatures')
}
function readHeroes(screen, heroes) {
  const { session } = screen
  session.heroes = heroes.map((hero, side) => {
    const name = heroName(screen, hero, side)
    const roster = hero.army.slots.map((unit, slot) => ({ ...unit, slot }))
    return { ...hero, ...(name === undefined ? {} : { name }), roster }
  })
  if (!session.joining) {
    session.lastJoiningName = ''
    return
  }
  const waiting = session.heroes[0]?.roster.find(isTroop)
  if (waiting?.name) session.lastJoiningName = waiting.name
}
export function keepSelection(session) {
  const { destination } = session
  const target = itemAt(session, destination)
  if (!itemAt(session, session.source)) {
    clearSelection(session)
    return
  }
  const limit =
    target && destination ? selectedLimit(session, destination.side, target) : 0
  if (limit) session.quantity = Math.min(session.quantity, limit)
  else session.destination = null
}
export function readExchange(
  { panel, receipts, screen },
  exchange,
  heroes,
  turn,
) {
  const { session } = screen
  session.joining = exchange.joining === true
  session.confirmFinish = false
  session.troopsOnly = exchange.troopsOnly === true
  if (session.troopsOnly) session.tab = 'troops'
  panel.dataset['troopsOnly'] = String(session.troopsOnly)
  panel.dataset['armyView'] = String(showsTroops(session))
  session.garrison = exchange.garrison === true
  panel.setAttribute('aria-label', panelLabel(screen))
  const changed = session.heroes.some(
    (hero, side) => hero.id !== heroes[side]?.id,
  )
  if (changed) receipts.reset()
  readHeroes(screen, heroes)
  session.turn = turn
  receipts.settle()
}
export function resetExchange(session) {
  session.joining = false
  session.confirmFinish = false
  session.troopsOnly = false
  session.held = false
  session.heroes = []
  session.tab = 'equipment'
}
