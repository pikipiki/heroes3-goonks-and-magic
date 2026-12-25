import { resourceDescriptors, resourceIconURL } from './resources.mjs'
const GOLD = 'gold'
const GOLD_FORMAT = new Intl.NumberFormat('fr-FR')
const NARROW_SPACES = /[\u00a0\u202f]/gu
function amountOf(resource) {
  return resource.key === GOLD
    ? GOLD_FORMAT.format(resource.value).replace(NARROW_SPACES, ' ')
    : String(resource.value)
}
export function resourcePrices({
  values,
  resourceTypes = [],
  assets = globalThis.window?.goonkAssetURLs || [],
}) {
  return resourceDescriptors(values, resourceTypes)
    .filter(({ value }) => value > 0)
    .map((resource) => ({
      name: resource.name,
      picture: resourceIconURL(resource, assets),
      amount: amountOf(resource),
    }))
}
