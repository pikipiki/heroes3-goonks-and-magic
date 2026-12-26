import { builderIntroduction } from './cave-builder-offers.mjs'
import { ruinOffer } from './cave-builder-ruin-offers.mjs'
import { plainGameText } from './game-text.mjs'

import type { Choice } from './cave-builder-page.types.mjs'
import type { RuinOffer } from './cave-builder-ruin-offers.types.mjs'
import type {
  BuilderContext,
  BuilderOfferAction,
  BuilderOfferLine,
  BuilderOfferMessageKey,
  BuilderOfferText,
  BuilderOfferValue,
  CaveBuilderOffersView,
} from './cave-builder-view.types.mjs'

const REBUILD_OPERATION = 2
const RECRUIT_GHOSTS_OPERATION = 4
const STANDARD_OPTION = 0
const FACTION_MESSAGES: readonly BuilderOfferMessageKey[] = [
  'caveBuilder.factionCastle',
  'caveBuilder.factionRampart',
  'caveBuilder.factionTower',
  'caveBuilder.factionInferno',
  'caveBuilder.factionNecropolis',
  'caveBuilder.factionDungeon',
  'caveBuilder.factionStronghold',
  'caveBuilder.factionFortress',
  'caveBuilder.factionConflux',
]

function rebuildStatus({
  rebuilding,
  reason,
  readyDay,
}: RuinOffer): BuilderOfferText {
  if (rebuilding) {
    return { key: 'caveBuilder.rebuildReady' }
  }

  if (reason) {
    return plainGameText(reason)
  }

  return { key: 'caveBuilder.rebuildWaiting', values: { readyDay } }
}

function ruinLines(offer: RuinOffer): BuilderOfferLine[] {
  const { gold, minimumExperience, minimumArmyHealth, ghosts } = offer
  const status = rebuildStatus(offer)
  const lines: BuilderOfferLine[] = [
    { text: status },
    { text: { key: 'caveBuilder.rebuildCost', values: { gold } } },
  ]

  if (minimumExperience || minimumArmyHealth) {
    const experience = Number(minimumExperience)
    const health = Number(minimumArmyHealth)
    lines.push({
      text: { key: 'caveBuilder.conditions', values: { experience, health } },
    })
  }

  if (ghosts) {
    const { count, needsArmySpace } = ghosts
    lines.push({ text: { key: 'caveBuilder.ghostCount', values: { count } } })

    if (needsArmySpace) {
      lines.push({ text: { key: 'caveBuilder.armySpace' } })
    }
  }

  return lines
}

function ghostPrice(
  cost: readonly number[],
  resourceNames: readonly string[],
): BuilderOfferValue {
  const parts: BuilderOfferText[] = []

  for (const [resourceIndex, amount] of cost.entries()) {
    if (amount) {
      const name = resourceNames[resourceIndex]
      const resource: BuilderOfferText = name
        ? plainGameText(name)
        : { key: 'caveBuilder.resourceFallback' }
      parts.push({
        key: 'caveBuilder.resourceAmount',
        values: { amount, resource },
      })
    }
  }

  if (parts.length === 0) {
    return { key: 'caveBuilder.free' }
  }

  return { parts }
}

function ruinActions(
  offer: RuinOffer,
  resourceNames: readonly string[],
): BuilderOfferAction[] {
  const actions: BuilderOfferAction[] = []
  const recruitment = offer.ghosts?.recruitment ?? []

  for (const ghost of recruitment) {
    const { count, cost } = ghost
    const price = ghostPrice(cost ?? [], resourceNames)
    const offerIndex = actions.length
    const choice: Choice = {
      offerIndex,
      operation: RECRUIT_GHOSTS_OPERATION,
      selection: count,
      option: STANDARD_OPTION,
    }
    const messageKey =
      count > 1 ? 'caveBuilder.ghostRecruitMany' : 'caveBuilder.ghostRecruitOne'
    const label: BuilderOfferText = {
      key: messageKey,
      values: { count, price },
    }
    const enabled = ghost.enabled === true

    actions.push({ choice, enabled, label })
  }

  for (const faction of offer.factions) {
    const offerIndex = actions.length
    const choice: Choice = {
      offerIndex,
      operation: REBUILD_OPERATION,
      selection: faction,
      option: STANDARD_OPTION,
    }
    const messageKey = FACTION_MESSAGES[faction] ?? 'caveBuilder.factionGoonks'
    const label: BuilderOfferText = { key: messageKey }

    actions.push({ choice, enabled: offer.rebuilding, label })
  }

  return actions
}

export function ruinOffersView(context: BuilderContext): CaveBuilderOffersView {
  const { snapshot: builder, resourceNames } = context
  const offer = ruinOffer(builder)
  const introduction = builderIntroduction(context)
  const details = ruinLines(offer)
  const intro = [...introduction, ...details]
  const actions = ruinActions(offer, resourceNames)
  const buildings: CaveBuilderOffersView['buildings'] = []

  return { intro, buildings, actions }
}
