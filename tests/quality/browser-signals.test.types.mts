import type { Checkout } from './page-scripts.test.types.mts'

export interface SignalCheckout extends Checkout {
  renames: Map<string, string>
}
