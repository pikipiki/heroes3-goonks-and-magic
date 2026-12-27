import { resourceDescriptors, resourceIconURL } from './resources.mjs'
import { findBuilding, visibleBuildings } from './town-building-model.mjs'
import { townBuildingCardImage } from './town-portrait.mjs'
import { escapeUI } from './ui/primitives.mjs'
const fallback = new URL('./h3-theme/town-hall.png', import.meta.url).href
const goldCost = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const iconURL = (resource) => resourceIconURL(resource, window.goonkAssetURLs)
const amountText = ({ key, value }) =>
  key === 'gold'
    ? goldCost.format(value).replace(/\u202f/g, ' ')
    : String(value)
function createImages() {
  const images = new Map()
  function request(url) {
    const image = new Image()
    const entry = { ready: false }
    const done = new Promise((resolve) => {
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
    ready: (url) => images.get(url)?.ready,
    preload(url) {
      const known = images.get(url)
      if (known) return known
      const entry = request(url)
      images.set(url, entry)
      return entry
    },
  }
}
export function createBuildingArtwork(asset) {
  const images = createImages()
  const urls = new Map()
  let signature = ''
  let entries = []
  function artURL(state, building) {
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
  function pictureURL(state, building) {
    return [artURL(state, building), fallback].find(images.ready)
  }
  function costRows(state, priced) {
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
