import { plainGameText } from './game-text.mjs'
import { buildReason } from './mobile-layout.mjs'
import { uiText } from './ui/primitives.mjs'
export const categories = [
  'Magie',
  'Défenses',
  'Économie',
  'Recrutement',
  'Spéciaux',
]
const categoryRules = [
  [/^mageGuild/, 'Magie'],
  [/^(fort|citadel|castle)$/, 'Défenses'],
  [
    /^(villageHall|townHall|cityHall|capitol|marketplace|resourceSilo)$/,
    'Économie',
  ],
  [/^(dwelling|tavern|blacksmith)/, 'Recrutement'],
]
export const localName = (key) => String(key ?? '').replace(/^.*:/s, '')
export function category({ key }) {
  const local = localName(key)
  const rule = categoryRules.find(([pattern]) => pattern.test(local))
  return rule ? rule[1] : 'Spéciaux'
}
const buildingText = (text) => plainGameText(text).replaceAll('{}', '').trim()
function nameOf(building) {
  const value = buildingText(building.name)
  return value === localName(building.key)
    ? value.replace(/([a-z])([A-Z])/g, '$1 $2')
    : value
}
export const displayName = (building) => nameOf(building) || 'Bâtiment sans nom'
export const descriptionOf = (building) => buildingText(building.description)
export const isGrail = ({ key }) => localName(key) === 'grail'
export const constructionReason = (building) =>
  building.needsGrail && building.state !== 2
    ? 'Amène un héros qui porte le Graal dans cette ville.'
    : buildReason(building.state)
export const turnReason = () =>
  uiText('Available on your turn', 'Disponible à ton tour')
export const visibleBuildings = (buildings = []) =>
  buildings.filter((building) => nameOf(building) || descriptionOf(building))
export function buildingCards(buildings) {
  const groups = new Map()
  return buildings.flatMap((building) => {
    const label = nameOf(building)
    if (!building.built || !label) return [building]
    const key = label.toLocaleLowerCase()
    const variants = groups.get(key)
    if (!variants) {
      const first = [building]
      groups.set(key, first)
      return [{ ...building, variants: first }]
    }
    const text = descriptionOf(building)
    if (!variants.some((variant) => descriptionOf(variant) === text))
      variants.push(building)
    return []
  })
}
function routePriority({ allowed, state }) {
  if (allowed) return 0
  return state === 6 || state === 5 ? 1 : 2
}
const missingCount = ({ missingPrerequisites }) =>
  missingPrerequisites?.length || 0
export function routeBuildings(state, target) {
  if (!target || target.built) return []
  const missing = new Set(target.missingPrerequisites)
  return (state.buildings || [])
    .filter(
      (building) =>
        missing.has(building.id) && !building.built && !isGrail(building),
    )
    .sort(
      (one, two) =>
        routePriority(one) - routePriority(two) ||
        missingCount(one) - missingCount(two),
    )
    .concat(target)
}
export const isLocked = ({ state }) => state === 8 || state === 9
export function prerequisites(state, building) {
  if (!building || !isLocked(building)) return []
  return routeBuildings(state, building).filter(
    (step) => step.id !== building.id,
  )
}
export const nextBuildingPrerequisite = (state, building) =>
  prerequisites(state, building)[0]
export const projectFor = (state, building) => ({
  id: building.id,
  steps: routeBuildings(state, building).map((step) => step.id),
})
export const findBuilding = (state, buildingId) =>
  state.buildings?.find((building) => building.id === buildingId)
export function isWide(body) {
  const viewport = body.closest('#mobile-app')
  if (!viewport) return false
  const { clientWidth, clientHeight } = viewport
  return clientWidth > clientHeight && clientWidth >= 640
}
