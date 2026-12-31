import type {
  armyOrders,
  exchangeOrders,
} from '../../web/engine/army-orders.mjs'
import type {
  battleOrders,
  spellbookOrders,
} from '../../web/engine/battle-orders.mjs'
import type {
  campaignOrders,
  gameOrders,
  lobbyOrders,
  mapOrders,
  onlineOrders,
  windowOrders,
} from '../../web/engine/game-orders.mjs'
import type {
  heroOrders,
  progressionOrders,
} from '../../web/engine/hero-orders.mjs'
import type {
  creatureOrders,
  marketOrders,
  recruitmentOrders,
  tavernOrders,
  townOrders,
} from '../../web/engine/town-orders.mjs'
type Groups = {
  army: typeof armyOrders
  exchange: typeof exchangeOrders
  battle: typeof battleOrders
  spellbook: typeof spellbookOrders
  campaign: typeof campaignOrders
  game: typeof gameOrders
  lobby: typeof lobbyOrders
  map: typeof mapOrders
  online: typeof onlineOrders
  window: typeof windowOrders
  hero: typeof heroOrders
  progression: typeof progressionOrders
  creature: typeof creatureOrders
  market: typeof marketOrders
  recruitment: typeof recruitmentOrders
  tavern: typeof tavernOrders
  town: typeof townOrders
}
type GroupActions<Group extends keyof Groups> = {
  [
    Command in keyof Groups[Group] & string as `${Group}.${Command}`
  ]: Groups[Group][Command]
}
type Actions = { [Group in keyof Groups]: GroupActions<Group> }[keyof Groups]
type KeysOf<Collection> = Collection extends unknown ? keyof Collection : never
export type OrderKey = KeysOf<Actions>
type RecordedSend = (code: number, ...values: (number | null)[]) => void
type ArgumentsOf<Collection, Key extends OrderKey> =
  Collection extends Record<
    Key,
    (send: RecordedSend, ...values: infer Values) => void
  >
    ? Values
    : never
export type Arguments = { [Key in OrderKey]: ArgumentsOf<Actions, Key> }
export type Action<Key extends OrderKey> = {
  [Name in Key]: (send: RecordedSend, ...values: Arguments[Name]) => void
}[Key]
export type OrderCase = {
  [Key in OrderKey]: [
    name: string,
    order: Action<Key>,
    values: Arguments[Key],
    expected: number[],
  ]
}[OrderKey]
