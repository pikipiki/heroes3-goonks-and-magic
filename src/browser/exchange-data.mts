import type { PortraitArea } from './hero-sheet-data.mjs'
import { required } from './required-value.mjs'

export interface ExchangeItem {
  readonly slot: number
  readonly id?: number
  readonly name?: string
  readonly count?: number
  readonly description?: string
  readonly icon?: number
  readonly backpack?: boolean
  readonly destinations?: readonly number[]
  readonly key?: string
  readonly shooter?: boolean
  readonly attack?: number
  readonly defense?: number
  readonly damageMin?: number
  readonly damageMax?: number
  readonly health?: number
  readonly speed?: number
}

export interface NativeExchangeHero {
  readonly id: number
  readonly name?: string
  readonly owned?: boolean
  readonly withdrawAllowed?: boolean
  readonly portrait?: PortraitArea | null
  readonly slots: readonly ExchangeItem[]
  readonly army: {
    readonly needsLastStack?: boolean
    readonly slots: readonly (Omit<ExchangeItem, 'slot'> | null)[]
  }
}

export interface ExchangeHero extends NativeExchangeHero {
  readonly roster: readonly ExchangeItem[]
}

export interface Selection {
  readonly side: number
  readonly slot: number
  readonly id: number | undefined
}

export interface PendingTransfer extends Selection {
  readonly count: number | undefined
  readonly transferredBetweenArmies?: boolean
  readonly cancel: () => void
}

export interface ExchangeSession {
  heroes: readonly ExchangeHero[]
  tab: string
  turn: boolean
  joining: boolean
  garrison: boolean
  troopsOnly: boolean
  source: Selection | null
  destination: Selection | null
  quantity: number
  splitMode: boolean
  pending: PendingTransfer | null
  message: string
  confirmFinish: boolean
  joinExchanged: boolean
  lastJoiningName: string
  held: boolean
  closing: boolean
}

export const createExchangeSession = (): ExchangeSession => ({
  heroes: [],
  tab: 'equipment',
  turn: false,
  joining: false,
  garrison: false,
  troopsOnly: false,
  source: null,
  destination: null,
  quantity: 1,
  splitMode: false,
  pending: null,
  message: '',
  confirmFinish: false,
  joinExchanged: false,
  lastJoiningName: '',
  held: false,
  closing: false,
})

export function clearSelection(session: ExchangeSession) {
  session.source = null
  session.destination = null
  session.quantity = 1
  session.splitMode = false
}

export const showsTroops = ({ tab }: ExchangeSession): boolean =>
  tab === 'troops'

export const heroAt = ({ heroes }: ExchangeSession, side: number) =>
  required(heroes[side], 'exchange hero')

export const slotsOf = (
  session: ExchangeSession,
  side: number,
): readonly ExchangeItem[] | undefined => {
  const hero = session.heroes[side]

  return showsTroops(session) ? hero?.roster : hero?.slots
}

export const itemAt = (
  session: ExchangeSession,
  selection: Selection | null,
): ExchangeItem | undefined =>
  selection
    ? slotsOf(session, selection.side)?.find(
        ({ id: itemId, slot }) =>
          slot === selection.slot && itemId === selection.id,
      )
    : undefined

export const isTroop = ({ count = 0, name }: ExchangeItem): boolean =>
  !!name && count > 0

export const troopSwap = (item: ExchangeItem, target: ExchangeItem) =>
  !!target.name && target.id !== item.id

export const mustKeepOne = ({ army, roster }: ExchangeHero): boolean =>
  !!army.needsLastStack && roster.filter(({ name }) => name).length === 1

export function canDismissTroop(
  session: ExchangeSession,
  hero: ExchangeHero | undefined,
  item: ExchangeItem | undefined,
): boolean {
  const { pending, turn } = session
  const available = showsTroops(session) && !!turn && !pending
  if (!available || !item?.name || !hero?.owned) return false

  return hero.withdrawAllowed !== false && !mustKeepOne(hero)
}

export function transferLimit(
  session: ExchangeSession,
  item: ExchangeItem,
  from: number,
  side: number,
  target: ExchangeItem,
): number {
  const troops = showsTroops(session)
  if (!session.turn) return 0

  const rearranges = session.troopsOnly && troops && item.slot !== target.slot
  if (from === side && !rearranges) return 0

  if (!troops) return item.destinations?.includes(target.slot) ? 1 : 0

  const hero = heroAt(session, from)
  const other = heroAt(session, side)
  const swap = troopSwap(item, target)
  if (!hero.owned || (swap && !other.owned)) return 0

  const leaves = from !== side
  if (leaves && hero.withdrawAllowed === false) return 0

  if (leaves && swap && other.withdrawAllowed === false) return 0

  const keepOne = leaves && !swap && mustKeepOne(hero)

  return Number(item.count) - (keepOne ? 1 : 0)
}

export function selectedLimit(
  session: ExchangeSession,
  side: number,
  target: ExchangeItem,
): number {
  const item = itemAt(session, session.source)

  return item && session.source
    ? transferLimit(session, item, session.source.side, side, target)
    : 0
}

export const hasWaitingTroops = (session: ExchangeSession): boolean =>
  session.joining && heroAt(session, 0).roster.some(isTroop)

export function splitLimit(session: ExchangeSession): number {
  const item = itemAt(session, session.source)
  const keepOne =
    showsTroops(session) &&
    !!item &&
    !!session.source &&
    mustKeepOne(heroAt(session, session.source.side))

  return Math.max(1, (item?.count || 1) - (keepOne ? 1 : 0))
}

export interface ExchangeChoice {
  readonly item: ExchangeItem | undefined
  readonly target: ExchangeItem | undefined
  readonly swap: boolean
  readonly limit: number
}

export function readChoice(session: ExchangeSession): ExchangeChoice {
  const { destination, source } = session
  const item = itemAt(session, source)
  const target = itemAt(session, destination)
  const limit =
    target && destination ? selectedLimit(session, destination.side, target) : 0
  const swap =
    !!target?.name &&
    (!showsTroops(session) ||
      troopSwap(required(item, 'selected unit'), target))

  return { item, target, swap, limit }
}

export function canSplit(
  session: ExchangeSession,
  { item, swap, target }: ExchangeChoice,
): boolean {
  const { pending, source, turn } = session
  const available = showsTroops(session) && !!turn && !pending
  const replaces = !!target && swap
  if (!available || !source || replaces) return false

  if (!item?.name || Number(item.count) <= 1) return false

  const hero = heroAt(session, source.side)

  return !!hero.owned && hero.withdrawAllowed !== false
}
