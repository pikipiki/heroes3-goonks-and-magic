import {
  intactBuildingOffer,
  MATERIALS,
} from './cave-builder-intact-offers.mjs'
import { plainGameText } from './game-text.mjs'
import { escapeUI } from './ui/material-components.mjs'
import type { IntactBuildingOffer } from './cave-builder-intact-offers.types.mjs'
import type {
  BuilderBuilding,
  BuilderData,
  GhostOffer,
  NativeBuilding,
} from './engine/cave-builder-schema.mjs'

export interface BuilderContext {
  readonly data: BuilderData
  readonly revision: string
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
export const materials = MATERIALS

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

function demolitionMarkup(offer: IntactBuildingOffer): string {
  const { selection, occupation, enabled, name } = offer
  if (!occupation) {
    return `<button type="button" data-builder-op="0" data-selection="${selection}" ${enabledWhen(enabled)}>Démolir ${safeText(name)}</button>`
  }

  const { occupants, evacuationGold, fightEnabled } = occupation

  return `<p>${occupants} créatures occupent ce bâtiment.</p><button type="button" data-builder-op="0" data-selection="${selection}" data-option="1" ${enabledWhen(enabled)}>Évacuer (${evacuationGold} or en plus) et démolir</button><button type="button" data-builder-op="1" data-selection="${selection}" ${enabledWhen(fightEnabled)}>Combattre les occupants puis démolir</button>`
}

function buildingMarkup(
  building: BuilderBuilding,
  buildings: readonly BuilderBuilding[],
): string {
  const offer = intactBuildingOffer(building)
  const { minimumExperience, minimumArmyHealth, reason, grailGold } = offer
  const salvage = offer.salvage
    .map(({ amount, material }) => `${amount} ${material}`)
    .join(', ')
  const warning = ruinWarning(building, buildings)
  const grail =
    grailGold === null
      ? ''
      : `<button type="button" data-builder-op="0" data-selection="26" data-option="1">Récupérer le Graal (${grailGold} or, aucun matériau)</button>`

  return `<article><h3>${safeText(offer.name)}</h3><p>Démolition : ${offer.gold} or.</p>${conditionsMarkup(minimumExperience, minimumArmyHealth)}<p>Matériaux récupérés : ${salvage || 'aucune ressource'}.</p>${warning ? `<p class="builder-ruin-warning">${safeText(warning)}</p>` : ''}${reason ? `<p>${safeText(reason)}</p>` : ''}${demolitionMarkup(offer)}${grail}</article>`
}

export function bodyMarkup(context: BuilderContext) {
  const buildings = context.data.buildings || []
  const content = context.data.ruined
    ? ruinMarkup(context)
    : buildings.map((item) => buildingMarkup(item, buildings)).join('')

  return introductionMarkup(context) + content
}
