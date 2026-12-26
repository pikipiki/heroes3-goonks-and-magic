import { resourceDescriptors, resourceIconURL } from './resources.mjs'
import type { ResourceDescriptor } from './resources.mjs'
import { findBuilding, visibleBuildings } from './town-building-model.mjs'
import type {
  ConstructionBuilding,
  ConstructionState,
} from './town-building-model.mjs'
import { townBuildingCardImage } from './town-portrait.mjs'
import type { TownAsset } from './town-portrait.mjs'
import { escapeUI } from './ui/primitives.mjs'

import type { TownBuildingCostRow } from '../components/town/TownBuildingCost/TownBuildingCost.types.js'

export interface PreparedImage {
  readonly ready: boolean
  readonly done: Promise<void>
}

export interface BuildingArtwork {
  readonly warm: (state: ConstructionState) => readonly PreparedImage[]
  readonly artURL: (
    state: ConstructionState,
    building: ConstructionBuilding,
  ) => string
  readonly pictureURL: (
    state: ConstructionState,
    building: ConstructionBuilding,
  ) => string | undefined
  readonly costRows: (
    state: ConstructionState,
    priced: PricedBuilding,
  ) => readonly TownBuildingCostRow[]
  readonly picture: (
    state: ConstructionState,
    building: ConstructionBuilding,
  ) => string
  readonly cost: (state: ConstructionState, priced: PricedBuilding) => string
}

interface PricedBuilding {
  readonly cost?: unknown
}

const fallback = new URL('./h3-theme/town-hall.png', import.meta.url).href
const goldCost = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

const iconURL = (resource: ResourceDescriptor) =>
  resourceIconURL(resource, window.goonkAssetURLs)

const amountText = ({ key, value }: ResourceDescriptor) =>
  key === 'gold'
    ? goldCost.format(value).replace(/\u202f/g, ' ')
    : String(value)

function createImages() {
  const images = new Map<string, PreparedImage>()

  function request(url: string): PreparedImage {
    const image = new Image()
    const entry = { ready: false }
    const done = new Promise<void>((resolve) => {
      const finish = () => {
        entry.ready = image.naturalWidth > 0
        resolve()
      }

      image.onload = finish
      image.onerror = finish
      image.src = url
      if (image.complete) finish()
    })

    return Object.assign(entry, { done })
  }

  return {
    ready: (url: string) => images.get(url)?.ready,
    preload(url: string): PreparedImage {
      const known = images.get(url)
      if (known) return known

      const entry = request(url)
      images.set(url, entry)

      return entry
    },
  }
}

export function createBuildingArtwork(asset: TownAsset): BuildingArtwork {
  const images = createImages()
  const urls = new Map<string, string>()
  let signature = ''
  let entries: readonly PreparedImage[] = []

  function artURL(state: ConstructionState, building: ConstructionBuilding) {
    const key = `${state.townFaction}/${building.key}`
    const known = urls.get(key)
    if (known !== undefined) return known

    const base = findBuilding(state, building.baseId)
    const url =
      townBuildingCardImage(state, building, asset) ||
      (base && townBuildingCardImage(state, base, asset)) ||
      fallback
    urls.set(key, url)

    return url
  }

  function pictureURL(
    state: ConstructionState,
    building: ConstructionBuilding,
  ): string | undefined {
    return [artURL(state, building), fallback].find(images.ready)
  }

  function costRows(
    state: ConstructionState,
    priced: PricedBuilding,
  ): readonly TownBuildingCostRow[] {
    const resources = resourceDescriptors(priced.cost, state.resourceTypes)
    const charged = resources.filter(({ value }) => value !== 0)

    return charged.map((resource) => {
      const { key: resourceKey, name: label } = resource
      const url = iconURL(resource)
      const iconUrl = images.ready(url) ? url : undefined
      const amount = amountText(resource)

      return { resourceKey, amount, label, iconUrl }
    })
  }

  return {
    artURL,
    pictureURL,
    costRows,
    warm(state) {
      if (state.mode !== 'town' && state.mode !== 'fort') return []

      const { townFaction, buildings, resourceTypes } = state
      const next = `${townFaction || ''}:${buildings?.length || 0}:${resourceTypes?.length || 0}`
      if (next === signature) return entries

      signature = next
      const icons = resourceDescriptors([0, 0, 0, 0, 0, 0, 0], resourceTypes)
        .map(iconURL)
        .filter(Boolean)
      entries = [
        images.preload(fallback),
        ...icons.map(images.preload),
        ...visibleBuildings(buildings).map((building) =>
          images.preload(artURL(state, building)),
        ),
      ]

      return entries
    },
    picture(state, building) {
      const shown = pictureURL(state, building)

      return shown
        ? `<img class="building-card-image" src="${escapeUI(shown)}" alt="">`
        : '<span class="building-card-image"></span>'
    },
    cost(state, priced) {
      const rows = costRows(state, priced).map(({ label, amount, iconUrl }) => {
        const name = escapeUI(label)

        return iconUrl
          ? `<span role="img" aria-label="${amount} ${name}" title="${name}"><img src="${escapeUI(iconUrl)}" alt="">${amount}</span>`
          : `<span>${amount} ${name}</span>`
      })

      return rows.length
        ? `<span class="building-cost">${rows.join('')}</span>`
        : ''
    },
  }
}
