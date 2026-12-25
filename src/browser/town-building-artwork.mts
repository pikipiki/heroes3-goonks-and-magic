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
  readonly picture: (
    state: ConstructionState,
    building: ConstructionBuilding,
  ) => string
  readonly cost: (
    state: ConstructionState,
    priced: { readonly cost?: unknown },
  ) => string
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

  return {
    artURL,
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
      const shown = [artURL(state, building), fallback].find(images.ready)

      return shown
        ? `<img class="building-card-image" src="${escapeUI(shown)}" alt="">`
        : '<span class="building-card-image"></span>'
    },
    cost(state, priced) {
      const rows = resourceDescriptors(priced.cost, state.resourceTypes)
        .filter(({ value }) => value)
        .map((resource) => {
          const url = iconURL(resource)
          const name = escapeUI(resource.name)
          const value = amountText(resource)

          return images.ready(url)
            ? `<span role="img" aria-label="${value} ${name}" title="${name}"><img src="${escapeUI(url)}" alt="">${value}</span>`
            : `<span>${value} ${name}</span>`
        })

      return rows.length
        ? `<span class="building-cost">${rows.join('')}</span>`
        : ''
    },
  }
}
