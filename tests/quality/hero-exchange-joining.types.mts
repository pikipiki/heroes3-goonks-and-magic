import type { ExchangePlayer } from './exchange-player-fixtures.types.mts'
import type {
  FixtureExchangeState,
  FixturePair,
  MountedExchange,
} from './hero-exchange-fixtures.types.mts'

export interface JoiningExchange {
  state: FixtureExchangeState<FixturePair>
  menu: MountedExchange
  player: ExchangePlayer
}
