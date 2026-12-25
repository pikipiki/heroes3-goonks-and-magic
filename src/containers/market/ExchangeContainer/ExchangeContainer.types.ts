import type { MarketServices } from '../../../browser/marketplace.mjs'
import type { MarketScreen } from '../../../utils/marketView.types'

export type ExchangeContainerProps = Pick<
  MarketServices,
  'actions' | 'pictureOf' | 'sections' | 'showClassic'
> & { readonly screen: MarketScreen }
