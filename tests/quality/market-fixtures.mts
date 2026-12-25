import type { MarketState } from '../../src/browser/engine/market-schema.mts'

export interface MarketFrame extends MarketState {
  readonly mode: string
}

const BASELINES = [
  'wood',
  'mercury',
  'ore',
  'sulfur',
  'crystal',
  'gems',
  'gold',
]

export const RESOURCE_TYPES: MarketState['resourceTypes'] = BASELINES.map(
  (name, index) => ({ id: index, key: name, scope: 'core', name }),
)

const MARKET: MarketFrame = {
  mode: 'market',
  turn: true,
  resources: [20, 0, 10, 0, 0, 0, 25000],
  resourceTypes: RESOURCE_TYPES,
  marketQuotes: [[0, 6, 2, 25]],
}

export function marketFrame(extra: Partial<MarketFrame> = {}): MarketFrame {
  return { ...MARKET, ...extra }
}
