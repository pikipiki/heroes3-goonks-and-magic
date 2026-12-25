import {
  compactResource,
  resourceDescriptors,
  resourceIconURL,
} from './resources.mjs'
const GOLD = 'gold'
const GOLD_FORMAT = new Intl.NumberFormat('fr-FR')
const NARROW_SPACES = /[\u00a0\u202f]/gu
function goldText(amount) {
  return GOLD_FORMAT.format(amount).replace(NARROW_SPACES, ' ')
}
function listPrices(
  {
    values,
    resourceTypes = [],
    assets = globalThis.window?.goonkAssetURLs || [],
  },
  amountOf,
) {
  return resourceDescriptors(values, resourceTypes)
    .filter(({ value }) => value > 0)
    .map((resource) => ({
      name: resource.name,
      picture: resourceIconURL(resource, assets),
      amount: amountOf(resource),
    }))
}
export function resourcePrices(priced) {
  return listPrices(priced, ({ key: resourceKey, value }) =>
    resourceKey === GOLD ? goldText(value) : String(value),
  )
}
export function creaturePurchasePrices({ quantity, ...priced }) {
  return listPrices(priced, ({ key: resourceKey, value }) =>
    resourceKey === GOLD
      ? goldText(value * quantity)
      : compactResource(value * quantity),
  )
}
