import { plainGameText } from './game-text.mjs'
import { escapeUI } from './ui/material-components.mjs'

export interface BuilderBuilding {
  readonly building: number
  readonly name?: string
  readonly gold?: number
  readonly minimumExperience?: number
  readonly minimumArmyHealth?: number
  readonly salvage?: readonly number[]
  readonly ruinExtensionLosses?: readonly { readonly name: string }[]
  readonly ruinStockLosses?: readonly {
    readonly count: number
    readonly tier: number
  }[]
  readonly reason?: string
  readonly occupants?: number
  readonly evacuationGold?: number
  readonly enabled?: boolean
  readonly fightEnabled?: boolean
  readonly recoverGrailAvailable?: boolean
  readonly recoverGrailGold?: number
}

interface GhostOffer {
  readonly count: number
  readonly enabled?: boolean
  readonly cost?: readonly number[]
}

export interface BuilderData {
  readonly available?: boolean
  readonly canAct?: boolean
  readonly hero: number
  readonly town: number
  readonly remaining?: number
  readonly movementCost?: number
  readonly ruined?: boolean
  readonly buildings?: readonly BuilderBuilding[]
  readonly rebuildReady?: boolean
  readonly rebuildReason?: string
  readonly rebuildReadyDay?: number
  readonly rebuildGold?: number
  readonly rebuildMinimumExperience?: number
  readonly rebuildMinimumArmyHealth?: number
  readonly rebuildFactions?: unknown
  readonly goonkFaction?: number
  readonly ghosts?: number
  readonly ghostArmySpace?: boolean
  readonly ghostRecruitment?: readonly GhostOffer[]
}

export interface NativeBuilding {
  readonly id: number
  readonly name?: string
  readonly built?: boolean
}

export interface BuilderContext {
  readonly data: BuilderData
  readonly extensions: readonly NativeBuilding[]
  readonly resourceNames: readonly string[]
}

const firstGoonkFaction = 9
const factions = [
  'Château',
  'Rempart',
  'Tour',
  'Enfer',
  'Nécropole',
  'Donjon',
  'Bastion',
  'Forteresse',
  'Conflux',
]
export const materials = [
  'Bois',
  'Mercure',
  'Minerai',
  'Soufre',
  'Cristal',
  'Gemmes',
]

const safeText = (value: unknown) =>
  escapeUI(plainGameText(String(value ?? '')))

const enabledWhen = (enabled: unknown) => (enabled ? '' : 'disabled')

const isHall = ({ building }: BuilderBuilding) =>
  building >= 10 && building <= 13

export function ruinWarning(
  building: BuilderBuilding | undefined,
  buildings: readonly BuilderBuilding[] = [],
) {
  if (!building) return ''

  const { ruinExtensionLosses, ruinStockLosses } = building
  const names = (ruinExtensionLosses || []).map(({ name }) => name)
  const stocks = (ruinStockLosses || [])
    .filter(({ count }) => count > 0)
    .map(({ count, tier }) => `${count} recrues du niveau ${tier}`)
  const losses = [...names, ...stocks]
  const ruins = isHall(building) && buildings.filter(isHall).length === 1

  return (
    (ruins ? 'Cette démolition met la ville en ruine. ' : '') +
    (losses.length
      ? `Les extensions ${losses.join(', ')} seront supprimées sans récupération.`
      : '')
  )
}

const conditionsMarkup = (experience?: number, health?: number) =>
  experience || health
    ? `<p>Conditions : ${Number(experience)} expérience ; ${Number(health)} points de vie dans l’armée.</p>`
    : ''

function introductionMarkup({ data, extensions }: BuilderContext) {
  const movement = data.movementCost
    ? `<p>Combattre des occupants coûte ${Number(data.movementCost)} points de déplacement.</p>`
    : ''
  const names = extensions.map(({ name }) => safeText(name)).join(', ')
  const warning = extensions.length
    ? `<p class="builder-ruin-warning">La mise en ruine supprimera aussi ${names} et leurs recrues en réserve, sans récupération.</p>`
    : ''

  return `<p>${Number(data.remaining)} démolitions restantes aujourd’hui. Vérifie les coûts et les ressources récupérées avant de confirmer.</p>${movement}${warning}`
}

function ghostMarkup(offer: GhostOffer, resourceNames: readonly string[]) {
  const { count, enabled, cost } = offer
  const price = (cost || [])
    .map((value, index) =>
      value
        ? `${Number(value)} ${safeText(resourceNames[index] || 'ressources')}`
        : '',
    )
    .filter(Boolean)
    .join(', ')

  return `<button type="button" data-builder-op="4" data-selection="${count}" ${enabledWhen(enabled)}>Recruter ${Number(count)} fantôme${count > 1 ? 's' : ''} (${price || 'gratuit'})</button>`
}

function ghostsMarkup({ data, resourceNames }: BuilderContext) {
  if (!data.ghosts) return ''

  const space =
    data.ghostArmySpace === false
      ? '<p>Libère une place dans ton armée pour les recruter.</p>'
      : ''
  const offers = (data.ghostRecruitment || []).map((offer) =>
    ghostMarkup(offer, resourceNames),
  )

  return `<p>${Number(data.ghosts)} fantômes restent dans la ruine.</p>${space}${offers.join('')}`
}

function factionsMarkup(data: BuilderData) {
  const { goonkFaction: goonks = -1, rebuildFactions, rebuildReady } = data
  const choices = factions.map((name, faction) => ({ name, faction }))
  if (Number.isInteger(goonks) && goonks >= firstGoonkFaction)
    choices.push({ name: 'Goonks', faction: goonks })

  return choices
    .filter(
      ({ faction }) =>
        !Array.isArray(rebuildFactions) || rebuildFactions.includes(faction),
    )
    .map(
      ({ name, faction }) =>
        `<button type="button" data-builder-op="2" data-selection="${faction}" ${enabledWhen(rebuildReady)}>${name}</button>`,
    )
    .join('')
}

function ruinMarkup(context: BuilderContext) {
  const { data } = context
  const waiting =
    data.rebuildReason ||
    `Reconstruction disponible au prochain tour indiqué : ${Number(data.rebuildReadyDay)}.`
  const conditions = conditionsMarkup(
    data.rebuildMinimumExperience,
    data.rebuildMinimumArmyHealth,
  )

  return `<p>${data.rebuildReady ? 'Choisis la faction de la ville reconstruite.' : waiting}</p><p>Coût : ${Number(data.rebuildGold)} or.</p>${conditions}${ghostsMarkup(context)}${factionsMarkup(data)}`
}

function demolitionMarkup(building: BuilderBuilding) {
  const { building: place, occupants, enabled, fightEnabled } = building
  if (!occupants)
    return `<button type="button" data-builder-op="0" data-selection="${place}" ${enabledWhen(enabled)}>Démolir ${safeText(building.name)}</button>`

  return `<p>${Number(occupants)} créatures occupent ce bâtiment.</p><button type="button" data-builder-op="0" data-selection="${place}" data-option="1" ${enabledWhen(enabled)}>Évacuer (${Number(building.evacuationGold)} or en plus) et démolir</button><button type="button" data-builder-op="1" data-selection="${place}" ${enabledWhen(fightEnabled)}>Combattre les occupants puis démolir</button>`
}

function buildingMarkup(
  building: BuilderBuilding,
  buildings: readonly BuilderBuilding[],
) {
  const { minimumExperience, minimumArmyHealth, reason } = building
  const salvage = (building.salvage || [])
    .map((amount, index) =>
      amount ? `${Number(amount)} ${materials[index]}` : '',
    )
    .filter(Boolean)
    .join(', ')
  const warning = ruinWarning(building, buildings)
  const grail = building.recoverGrailAvailable
    ? `<button type="button" data-builder-op="0" data-selection="26" data-option="1">Récupérer le Graal (${Number(building.recoverGrailGold)} or, aucun matériau)</button>`
    : ''

  return `<article><h3>${safeText(building.name)}</h3><p>Démolition : ${Number(building.gold)} or.</p>${conditionsMarkup(minimumExperience, minimumArmyHealth)}<p>Matériaux récupérés : ${salvage || 'aucune ressource'}.</p>${warning ? `<p class="builder-ruin-warning">${safeText(warning)}</p>` : ''}${reason ? `<p>${safeText(reason)}</p>` : ''}${demolitionMarkup(building)}${grail}</article>`
}

export function bodyMarkup(context: BuilderContext) {
  const buildings = context.data.buildings || []
  const content = context.data.ruined
    ? ruinMarkup(context)
    : buildings.map((item) => buildingMarkup(item, buildings)).join('')

  return introductionMarkup(context) + content
}
