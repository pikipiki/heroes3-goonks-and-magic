import { required } from './required-value.mjs'
export const createExchangeSession = () => ({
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
export function clearSelection(session) {
  session.source = null
  session.destination = null
  session.quantity = 1
  session.splitMode = false
}
export const showsTroops = ({ tab }) => tab === 'troops'
export const heroAt = ({ heroes }, side) =>
  required(heroes[side], 'exchange hero')
export const slotsOf = (session, side) => {
  const hero = session.heroes[side]
  return showsTroops(session) ? hero?.roster : hero?.slots
}
export const itemAt = (session, selection) =>
  selection
    ? slotsOf(session, selection.side)?.find(
        ({ id: itemId, slot }) =>
          slot === selection.slot && itemId === selection.id,
      )
    : undefined
export const isTroop = ({ count = 0, name }) => !!name && count > 0
export const troopSwap = (item, target) =>
  !!target.name && target.id !== item.id
export const mustKeepOne = ({ army, roster }) =>
  !!army.needsLastStack && roster.filter(({ name }) => name).length === 1
export function canDismissTroop(session, hero, item) {
  const { pending, turn } = session
  const available = showsTroops(session) && !!turn && !pending
  if (!available || !item?.name || !hero?.owned) return false
  return hero.withdrawAllowed !== false && !mustKeepOne(hero)
}
export function transferLimit(session, item, from, side, target) {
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
export function selectedLimit(session, side, target) {
  const item = itemAt(session, session.source)
  return item && session.source
    ? transferLimit(session, item, session.source.side, side, target)
    : 0
}
export const hasWaitingTroops = (session) =>
  session.joining && heroAt(session, 0).roster.some(isTroop)
export function splitLimit(session) {
  const item = itemAt(session, session.source)
  const keepOne =
    showsTroops(session) &&
    !!item &&
    !!session.source &&
    mustKeepOne(heroAt(session, session.source.side))
  return Math.max(1, (item?.count || 1) - (keepOne ? 1 : 0))
}
export function readChoice(session) {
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
export function canSplit(session, { item, swap, target }) {
  const { pending, source, turn } = session
  const available = showsTroops(session) && !!turn && !pending
  const replaces = !!target && swap
  if (!available || !source || replaces) return false
  if (!item?.name || Number(item.count) <= 1) return false
  const hero = heroAt(session, source.side)
  return !!hero.owned && hero.withdrawAllowed !== false
}
