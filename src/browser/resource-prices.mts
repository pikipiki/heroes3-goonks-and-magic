import {
  compactResource,
  resourceDescriptors,
  resourceIconURL,
} from './resources.mjs'
import type { AssetLocation, ResourceDescriptor } from './resources.mjs'

export interface ResourcePrice {
  readonly name: string
  readonly picture: string
  readonly amount: string
}

export interface PricedResources {
  readonly values: unknown
  readonly resourceTypes?: unknown
  readonly assets?: readonly AssetLocation[]
}

export interface CreaturePurchase extends PricedResources {
  readonly quantity: number
}

const GOLD = 'gold'
const GOLD_FORMAT = new Intl.NumberFormat('fr-FR')
const NARROW_SPACES = /[\u00a0\u202f]/gu

function goldText(amount: number): string {
  return GOLD_FORMAT.format(amount).replace(NARROW_SPACES, ' ')
}

function listPrices(
  {
    values,
    resourceTypes = [],
    assets = globalThis.window?.goonkAssetURLs || [],
  }: PricedResources,
  amountOf: (resource: ResourceDescriptor) => string,
): readonly ResourcePrice[] {
  return resourceDescriptors(values, resourceTypes)
    .filter(({ value }) => value > 0)
    .map((resource) => ({
      name: resource.name,
      picture: resourceIconURL(resource, assets),
      amount: amountOf(resource),
    }))
}

export function resourcePrices(
  priced: PricedResources,
): readonly ResourcePrice[] {
  return listPrices(priced, ({ key: resourceKey, value }) =>
    resourceKey === GOLD ? goldText(value) : String(value),
  )
}

export function creaturePurchasePrices({
  quantity,
  ...priced
}: CreaturePurchase): readonly ResourcePrice[] {
  return listPrices(priced, ({ key: resourceKey, value }) =>
    resourceKey === GOLD
      ? goldText(value * quantity)
      : compactResource(value * quantity),
  )
}
