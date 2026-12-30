import { plainGameText } from './game-text.mjs'
import { buildReason } from './mobile-layout.mjs'
import type {
  TownBuilding,
  TownCreature,
  TownState,
} from './town-portrait-layout.mjs'
import { uiText } from './ui/primitives.mjs'

export interface Improvement {
  readonly growth?: boolean
  readonly current: number
  readonly amount: number
  readonly availableToday?: boolean
  readonly affordable?: boolean
  readonly cost?: unknown
}

export interface UnlockedCreature extends TownCreature {
  readonly key?: string
  readonly name?: string
}

export interface ConstructionBuilding extends TownBuilding {
  readonly state: number
  readonly description?: string | null
  readonly allowed?: boolean
  readonly needsGrail?: boolean
  readonly missingPrerequisites?: readonly number[]
  readonly cost?: unknown
  readonly improvement?: Improvement | null
  readonly unlocksCreature?: UnlockedCreature | null
}

export interface BuildingCard extends ConstructionBuilding {
  readonly variants?: ConstructionBuilding[]
}

export interface ConstructionState extends TownState {
  readonly turn?: boolean
  readonly townName?: string
  readonly armyTownId?: number | null
  readonly resourceTypes?: readonly unknown[]
  readonly buildings?: readonly ConstructionBuilding[] | undefined
}

export interface UnlockRoute {
  readonly id: number
  readonly name?: string | null | undefined
  readonly unitId?: number | undefined
}

export interface BuildingProject {
  readonly id: number
  readonly steps: readonly number[]
}

export interface ConstructionView {
  tab: string
  filter: string
  selected: number | null
  lockedOpen: boolean
  projectExpanded: boolean | undefined
  unlockRoute: UnlockRoute | null
  project: BuildingProject | null
  construction: number | undefined
}

export const categories = [
  'Magie',
  'Défenses',
  'Économie',
  'Recrutement',
  'Spéciaux',
]

const categoryRules: readonly (readonly [RegExp, string])[] = [
  [/^mageGuild/, 'Magie'],
  [/^(fort|citadel|castle)$/, 'Défenses'],
  [
    /^(villageHall|townHall|cityHall|capitol|marketplace|resourceSilo)$/,
    'Économie',
  ],
  [/^(dwelling|tavern|blacksmith)/, 'Recrutement'],
]

type Named = Pick<ConstructionBuilding, 'key' | 'name'>

export const localName = (key: string | undefined) =>
  String(key ?? '').replace(/^.*:/s, '')

export function category({ key }: Named): string {
  const local = localName(key)
  const rule = categoryRules.find(([pattern]) => pattern.test(local))

  return rule ? rule[1] : 'Spéciaux'
}

const buildingText = (text: unknown) =>
  plainGameText(text).replaceAll('{}', '').trim()

function nameOf(building: Named) {
  const value = buildingText(building.name)

  return value === localName(building.key)
    ? value.replace(/([a-z])([A-Z])/g, '$1 $2')
    : value
}

export const displayName = (building: Named) =>
  nameOf(building) || 'Bâtiment sans nom'

export const descriptionOf = (building: ConstructionBuilding) =>
  buildingText(building.description)

export const isGrail = ({ key }: Named) => localName(key) === 'grail'

export const constructionReason = (building: ConstructionBuilding) =>
  building.needsGrail && building.state !== 2
    ? 'Amène un héros qui porte le Graal dans cette ville.'
    : buildReason(building.state)

export const turnReason = () =>
  uiText('Available on your turn', 'Disponible à ton tour')

export const visibleBuildings = (
  buildings: readonly ConstructionBuilding[] = [],
) => buildings.filter((building) => nameOf(building) || descriptionOf(building))

export function buildingCards(
  buildings: readonly ConstructionBuilding[],
): BuildingCard[] {
  const groups = new Map<string, ConstructionBuilding[]>()

  return buildings.flatMap((building): BuildingCard[] => {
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

function routePriority({ allowed, state }: ConstructionBuilding) {
  if (allowed) return 0

  return state === 6 || state === 5 ? 1 : 2
}

const missingCount = ({ missingPrerequisites }: ConstructionBuilding) =>
  missingPrerequisites?.length || 0

export function routeBuildings(
  state: ConstructionState,
  target: ConstructionBuilding | undefined,
): ConstructionBuilding[] {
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

export const isLocked = ({ state }: ConstructionBuilding) =>
  state === 8 || state === 9

export function prerequisites(
  state: ConstructionState,
  building: ConstructionBuilding | null | undefined,
): ConstructionBuilding[] {
  if (!building || !isLocked(building)) return []

  return routeBuildings(state, building).filter(
    (step) => step.id !== building.id,
  )
}

export const nextBuildingPrerequisite = (
  state: ConstructionState,
  building: ConstructionBuilding | null | undefined,
): ConstructionBuilding | undefined => prerequisites(state, building)[0]

export const projectFor = (
  state: ConstructionState,
  building: ConstructionBuilding,
): BuildingProject => ({
  id: building.id,
  steps: routeBuildings(state, building).map((step) => step.id),
})

export const findBuilding = (
  state: ConstructionState,
  buildingId: number | null | undefined,
) => state.buildings?.find((building) => building.id === buildingId)

export function isWide(body: Element): boolean {
  const viewport = body.closest('#mobile-app')
  if (!viewport) return false

  const { clientWidth, clientHeight } = viewport

  return clientWidth > clientHeight && clientWidth >= 640
}
