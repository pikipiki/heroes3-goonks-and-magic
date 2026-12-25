import type { MarketServices } from '../../../browser/marketplace.mjs'

export type MarketContainerProps = Omit<MarketServices, 'send'>
