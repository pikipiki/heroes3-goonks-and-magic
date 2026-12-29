import {
  createCreaturePortraitArtworkNode,
  createCreaturePortraitNode,
} from './creature-portraits.mjs'
import { hasHDCreaturePortrait } from './goonk-hd-portraits.mjs'

import type {
  MobileArtwork,
  MobilePortraitSubject,
} from './mobile-artwork.types.mjs'
import type { AssetLocation } from './resources.mjs'

const NATIVE_PORTRAIT =
  'img[data-native-portrait]:not([data-react-hero-portrait])'

function spriteEnding(
  asset: AssetLocation,
  folder: string,
  iconKey: string,
): boolean {
  return asset.path.toLowerCase().endsWith(folder + iconKey)
}

export function createMobileArtwork(): MobileArtwork {
  let assetEntries: readonly AssetLocation[] | null = null
  const addresses = new Map<string, string>()

  function asset(icon: MobilePortraitSubject['icon']): string {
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

  function portraitSource(
    unit?: MobilePortraitSubject | null,
  ): string | undefined {
    return hasHDCreaturePortrait(unit) ? undefined : asset(unit?.icon)
  }

  function portrait(
    unit: MobilePortraitSubject,
  ): HTMLImageElement | HTMLCanvasElement {
    return createCreaturePortraitArtworkNode(unit, portraitSource(unit))
  }

  return { asset, portraitSource, portrait }
}

function restorePortrait(event: Event): void {
  const image = event.target
  if (image instanceof HTMLImageElement && image.matches(NATIVE_PORTRAIT)) {
    const canvas = createCreaturePortraitNode({
      id: Number(image.dataset.nativePortrait),
      name: image.alt,
    })
    image.replaceWith(canvas)
  }
}

export function bindMobilePortraitFallback(root: HTMLElement): void {
  root.addEventListener('error', restorePortrait, true)
}
