import { getLanguage } from './locale-state.mjs'
const baselines = [
  { key: 'wood', french: 'Bois', english: 'Wood' },
  { key: 'mercury', french: 'Mercure', english: 'Mercury' },
  { key: 'ore', french: 'Minerai', english: 'Ore' },
  { key: 'sulfur', french: 'Soufre', english: 'Sulfur' },
  { key: 'crystal', french: 'Cristaux', english: 'Crystal' },
  { key: 'gems', french: 'Gemmes', english: 'Gems' },
  { key: 'gold', french: 'Or', english: 'Gold' },
]
const spriteFolders = ['/sprites2x/', '/sprites/']
const largestFullAmount = 99999
const goldInteger = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const resolvedIcons = new WeakMap()
const baselineIcons = new Map()
export const RESOURCE_TYPES = baselines.map(({ key, french }) => [key, french])
const formatNumber = (value, maximumFractionDigits) =>
  new Intl.NumberFormat(getLanguage() === 'fr' ? 'fr-FR' : 'en-US', {
    maximumFractionDigits,
  }).format(value)
const amountOf = (value) =>
  Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : 0
const isFields = (value) => typeof value === 'object' && value !== null
const listOf = (value) => (Array.isArray(value) ? value : [])
const textOf = (value) => (typeof value === 'string' ? value : '')
export function compactResource(value) {
  const amount = amountOf(value)
  const size = Math.abs(amount)
  if (size < 1000) return String(amount)
  const [divisor, suffix] = size >= 1e6 ? [1e6, 'M'] : [1e3, 'k']
  return formatNumber(Math.trunc((amount / divisor) * 10) / 10, 1) + suffix
}
function resourceLabel(index, native, baseline, french) {
  if (baseline) return french ? baseline.french : baseline.english
  const fallback = `${french ? 'Ressource' : 'Resource'} ${index + 1}`
  return textOf(native['name']) || fallback
}
export function resourceDescriptors(
  values,
  metadata = [],
  language = getLanguage(),
) {
  const amounts = listOf(values)
  const types = listOf(metadata)
  const length = Math.max(amounts.length, types.length)
  return Array.from({ length }, (_item, index) => {
    const type = types[index]
    const native = isFields(type) ? type : {}
    const nativeId = native['id']
    const baseline = baselines[index]
    return {
      index,
      id:
        typeof nativeId === 'number' && Number.isInteger(nativeId)
          ? nativeId
          : index,
      key: baseline?.key || textOf(native['key']) || `resource-${index}`,
      name: resourceLabel(index, native, baseline, language === 'fr'),
      scope: textOf(native['scope']),
      icon: textOf(native['icon']),
      value: amountOf(amounts[index]),
      baseline: Boolean(baseline),
    }
  })
}
function baselineIconURL(key) {
  const known = baselineIcons.get(key)
  if (known !== undefined) return known
  const path = `./h3-theme/resource-${key}.png`
  const address = new URL(path, import.meta.url).href
  baselineIcons.set(key, address)
  return address
}
export function resourceIconURL(resource, entries = []) {
  if (resource.baseline) return baselineIconURL(resource.key)
  if (!resource.icon) return ''
  const known = resolvedIcons.get(entries) || new Map()
  resolvedIcons.set(entries, known)
  const cacheKey = `${resource.scope || ''}\n${resource.icon}`
  const cached = known.get(cacheKey)
  if (cached !== undefined) return cached
  const address = findResourceIcon(resource, entries)
  known.set(cacheKey, address)
  return address
}
function findResourceIcon({ icon, scope }, entries) {
  const file = icon.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase()
  if (file.split('/').includes('..')) return ''
  const owner = scope
    ? `/mods/${scope.toLowerCase().split('.').join('/mods/')}/content`
    : ''
  for (const folder of spriteFolders) {
    const ending = owner + folder + file
    const match = entries.find(({ path }) =>
      `/${path.replace(/\\/g, '/').toLowerCase()}`.endsWith(ending),
    )
    if (match?.url) return match.url
  }
  return ''
}
export function formatResourceCost(values, metadata = []) {
  if (!Array.isArray(values)) return ''
  return resourceDescriptors(values, metadata)
    .filter(({ value }) => value !== 0)
    .map(
      ({ value, baseline, name }) =>
        `${value} ${baseline ? name.toLocaleLowerCase('fr-FR') : name}`,
    )
    .join(' · ')
}
function createResourceName(name) {
  const fallback = document.createElement('span')
  fallback.className = 'resource-name'
  fallback.textContent = name
  fallback.setAttribute('aria-hidden', 'true')
  return fallback
}
function createResourceIcon(item, { name, url }) {
  const image = document.createElement('img')
  image.alt = ''
  image.width = 22
  image.height = 20
  image.onerror = () => {
    image.onerror = null
    item.replaceChild(createResourceName(name), image)
  }
  item.append(image)
  image.src = url
}
function createResourceItem(row) {
  const item = document.createElement('span')
  item.className = 'mobile-resource'
  item.dataset['resource'] = row.key
  item.dataset['resourceId'] = String(row.id)
  item.setAttribute('role', 'listitem')
  if (row.url) createResourceIcon(item, row)
  else item.append(createResourceName(row.name))
  const quantity = document.createElement('span')
  quantity.className = 'resource-quantity'
  quantity.setAttribute('aria-hidden', 'true')
  item.append(quantity)
  return item
}
function displayedAmount({ key, value }) {
  if (key === 'gold') return goldInteger.format(value)
  return Math.abs(value) <= largestFullAmount
    ? formatNumber(value, 0)
    : compactResource(value)
}
function updateResourceItem(item, row) {
  const quantity = item?.lastElementChild
  if (!item || !quantity)
    throw new TypeError(`Resource row is missing: ${row.key}`)
  const label = `${row.name} : ${formatNumber(row.value, 0)}`
  item.setAttribute('title', label)
  item.setAttribute('aria-label', label)
  const text = displayedAmount(row)
  if (quantity.textContent !== text) quantity.textContent = text
}
export function renderResources(
  container,
  values,
  metadata = [],
  { assets = globalThis.window?.goonkAssetURLs || [] } = {},
) {
  if (!Array.isArray(values) || values.length < baselines.length) {
    container.replaceChildren()
    delete container.dataset['resourceSignature']
    return false
  }
  const rows = resourceDescriptors(values, metadata).map((row) => ({
    ...row,
    url: resourceIconURL(row, assets),
  }))
  container.setAttribute('role', 'list')
  container.setAttribute(
    'aria-label',
    getLanguage() === 'fr' ? 'Ressources du royaume' : 'Kingdom resources',
  )
  container.style.setProperty('--resource-count', String(rows.length))
  const signature = JSON.stringify(
    rows.map(({ id: resourceId, key, name, scope, url }) => ({
      id: resourceId,
      key,
      name,
      scope,
      url,
    })),
  )
  if (container.dataset['resourceSignature'] !== signature) {
    container.replaceChildren()
    for (const row of rows) container.append(createResourceItem(row))
    container.dataset['resourceSignature'] = signature
  }
  rows.forEach((row, index) =>
    updateResourceItem(container.children[index], row),
  )
  return true
}
