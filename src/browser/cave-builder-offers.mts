import { MATERIALS } from './cave-builder-intact-offers.mjs'
import { ruinOffer } from './cave-builder-ruin-offers.mjs'
import { plainGameText } from './game-text.mjs'
import { escapeUI } from './ui/material-components.mjs'
import type {
  RuinGhosts,
  RuinOffer,
} from './cave-builder-ruin-offers.types.mjs'
import type {
  BuilderContext,
  BuilderOfferLine,
} from './cave-builder-view.types.mjs'
import type { BuilderBuilding, GhostOffer } from './engine/cave-builder-schema.mjs'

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

export function builderIntroduction({
  snapshot: builder,
  extensions,
}: BuilderContext): BuilderOfferLine[] {
  const remaining = Number(builder.remaining)
  const intro: BuilderOfferLine[] = [
    { text: { key: 'caveBuilder.remaining', values: { remaining } } },
  ]

  if (builder.movementCost) {
    const movement = builder.movementCost
    intro.push({
      text: { key: 'caveBuilder.movementCost', values: { movement } },
    })
  }

  if (extensions.length > 0) {
    const names = extensions.map(({ name }) => plainGameText(name))
    const extensionNames = names.join(', ')
    intro.push({
      text: { key: 'caveBuilder.extensionLoss', values: { extensionNames } },
      warning: true,
    })
  }

  return intro
}

const conditionsMarkup = (experience?: number, health?: number) =>
  experience || health
    ? `<p>Conditions : ${Number(experience)} expérience ; ${Number(health)} points de vie dans l’armée.</p>`
    : ''

function introductionMarkup({ snapshot, extensions }: BuilderContext) {
  const movement = snapshot.movementCost
    ? `<p>Combattre des occupants coûte ${Number(snapshot.movementCost)} points de déplacement.</p>`
    : ''
  const names = extensions.map(({ name }) => safeText(name)).join(', ')
  const warning = extensions.length
    ? `<p class="builder-ruin-warning">La mise en ruine supprimera aussi ${names} et leurs recrues en réserve, sans récupération.</p>`
    : ''

  return `<p>${Number(snapshot.remaining)} démolitions restantes aujourd’hui. Vérifie les coûts et les ressources récupérées avant de confirmer.</p>${movement}${warning}`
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

function ghostsMarkup(
  ghosts: RuinGhosts | null,
  resourceNames: readonly string[],
): string {
  if (!ghosts) {
    return ''
  }

  const { count, needsArmySpace, recruitment } = ghosts
  const space = needsArmySpace
    ? '<p>Libère une place dans ton armée pour les recruter.</p>'
    : ''
  const offers = recruitment.map((offer) => ghostMarkup(offer, resourceNames))

  return `<p>${count} fantômes restent dans la ruine.</p>${space}${offers.join('')}`
}

function factionsMarkup({
  factions: available,
  rebuilding,
}: RuinOffer): string {
  const buttons = available.map((faction) => {
    const name = factions[faction] ?? 'Goonks'

    return `<button type="button" data-builder-op="2" data-selection="${faction}" ${enabledWhen(rebuilding)}>${name}</button>`
  })

  return buttons.join('')
}

function ruinMarkup({ snapshot, resourceNames }: BuilderContext): string {
  const offer = ruinOffer(snapshot)
  const { reason, readyDay, gold, rebuilding, ghosts } = offer
  const waiting =
    reason ||
    `Reconstruction disponible au prochain tour indiqué : ${readyDay}.`
  const conditions = conditionsMarkup(
    offer.minimumExperience,
    offer.minimumArmyHealth,
  )

  return `<p>${rebuilding ? 'Choisis la faction de la ville reconstruite.' : waiting}</p><p>Coût : ${gold} or.</p>${conditions}${ghostsMarkup(ghosts, resourceNames)}${factionsMarkup(offer)}`
}

export function ruinBodyMarkup(context: BuilderContext): string {
  return introductionMarkup(context) + ruinMarkup(context)
}
