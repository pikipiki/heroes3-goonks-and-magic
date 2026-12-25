import { resourceDescriptors, resourceIconURL } from './resources.mjs'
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

const GOLD = 'gold'
const GOLD_FORMAT = new Intl.NumberFormat('fr-FR')
const NARROW_SPACES = /[\u00a0\u202f]/gu

function amountOf(resource: ResourceDescriptor): string {
  return resource.key === GOLD
    ? GOLD_FORMAT.format(resource.value).replace(NARROW_SPACES, ' ')
    : String(resource.value)
}

export function resourcePrices({
  values,
  resourceTypes = [],
  assets = globalThis.window?.goonkAssetURLs || [],
}: PricedResources): readonly ResourcePrice[] {
  return resourceDescriptors(values, resourceTypes)
    .filter(({ value }) => value > 0)
    .map((resource) => ({
      name: resource.name,
      picture: resourceIconURL(resource, assets),
      amount: amountOf(resource),
    }))
}
