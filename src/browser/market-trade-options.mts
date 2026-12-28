import type {
  MarketTradeOption,
  MarketTradeResource,
} from './market-trade-options.types.mts'

export function marketTradeOptions(
  resources: readonly MarketTradeResource[],
  opposite: string | number | undefined,
  separator: string,
): MarketTradeOption[] {
  return resources.map((resource) => {
    const label = resource.name + separator + resource.balance
    const isDisabled = resource.id === opposite

    return { value: resource.id, label, disabled: isDisabled }
  })
}
