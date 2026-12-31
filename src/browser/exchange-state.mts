import {
  clearSelection,
  isTroop,
  itemAt,
  selectedLimit,
  showsTroops,
} from './exchange-data.mjs'
import type { ExchangeSession, NativeExchangeHero } from './exchange-data.mjs'
import type { ExchangeReceipts } from './exchange-receipts.mjs'
import { translate } from './exchange-slot-markup.mjs'
import type { ExchangeScreen } from './exchange-slot-markup.mjs'

export interface NativeExchange {
  readonly heroes?: readonly NativeExchangeHero[]
  readonly joining?: boolean
  readonly troopsOnly?: boolean
  readonly garrison?: boolean
  readonly classicOnly?: boolean | undefined
}

export interface ExchangeState {
  readonly mode?: string
  readonly turn?: boolean
  readonly campaignPending?: unknown
  readonly heroExchange?: NativeExchange | null
}

interface ExchangeParts {
  readonly panel: HTMLElement
  readonly receipts: ExchangeReceipts
  readonly screen: ExchangeScreen
}

export function panelLabel(screen: ExchangeScreen) {
  return screen.session.troopsOnly
    ? translate(screen, 'Répartir les troupes', 'Arrange army')
    : translate(screen, 'Échange entre héros', 'Hero exchange')
}

function heroName(
  screen: ExchangeScreen,
  { name }: NativeExchangeHero,
  side: number,
) {
  const { garrison, joining, troopsOnly } = screen.session
  if (!troopsOnly || side !== 0 || garrison) return name

  return joining
    ? translate(screen, 'Créatures à accueillir', 'Joining creatures')
    : translate(screen, 'Créatures proposées', 'Available creatures')
}

function readHeroes(
  screen: ExchangeScreen,
  heroes: readonly NativeExchangeHero[],
) {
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

export function keepSelection(session: ExchangeSession) {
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
  { panel, receipts, screen }: ExchangeParts,
  exchange: NativeExchange,
  heroes: readonly NativeExchangeHero[],
  turn: boolean,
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

export function resetExchange(session: ExchangeSession) {
  session.joining = false
  session.confirmFinish = false
  session.troopsOnly = false
  session.held = false
  session.heroes = []
  session.tab = 'equipment'
}
