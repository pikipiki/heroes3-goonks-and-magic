import {
  createCreaturePortraitArtworkNode,
  createCreaturePortraitNode,
} from './creature-portraits.mjs'
import { hasHDCreaturePortrait } from './goonk-hd-portraits.mjs'
const NATIVE_PORTRAIT =
  'img[data-native-portrait]:not([data-react-hero-portrait])'
function spriteEnding(asset, folder, iconKey) {
  return asset.path.toLowerCase().endsWith(folder + iconKey)
}
export function createMobileArtwork() {
  let assetEntries = null
  const addresses = new Map()
  function asset(icon) {
    if (typeof icon !== 'string' || !icon) {
      return ''
    }
    const entries = window.goonkAssetURLs || []
    if (entries !== assetEntries) {
      assetEntries = entries
      addresses.clear()
    }
    const iconKey = icon.toLowerCase()
    const cached = addresses.get(iconKey)
    if (cached !== undefined) {
      return cached
    }
    const detailed = entries.find((entry) =>
      spriteEnding(entry, '/sprites2x/', iconKey),
    )
    const match =
      detailed ||
      entries.find((entry) => spriteEnding(entry, '/sprites/', iconKey))
    const address = match?.url || ''
    addresses.set(iconKey, address)
    return address
  }
  function portraitSource(unit) {
    return hasHDCreaturePortrait(unit) ? undefined : asset(unit?.icon)
  }
  function portrait(unit) {
    return createCreaturePortraitArtworkNode(unit, portraitSource(unit))
  }
  return { asset, portraitSource, portrait }
}
function restorePortrait(event) {
  const image = event.target
  if (image instanceof HTMLImageElement && image.matches(NATIVE_PORTRAIT)) {
    const canvas = createCreaturePortraitNode({
      id: Number(image.dataset.nativePortrait),
      name: image.alt,
    })
    image.replaceWith(canvas)
  }
}
export function bindMobilePortraitFallback(root) {
  root.addEventListener('error', restorePortrait, true)
}
