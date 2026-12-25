import { builderIntroduction } from './cave-builder-offers.mjs'
import { ruinOffer } from './cave-builder-ruin-offers.mjs'
import { plainGameText } from './game-text.mjs'
const REBUILD_OPERATION = 2
const RECRUIT_GHOSTS_OPERATION = 4
const STANDARD_OPTION = 0
const FACTION_MESSAGES = [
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
function rebuildStatus({ rebuilding, reason, readyDay }) {
  if (rebuilding) {
    return { key: 'caveBuilder.rebuildReady' }
  }
  if (reason) {
    return plainGameText(reason)
  }
  return { key: 'caveBuilder.rebuildWaiting', values: { readyDay } }
}
function ruinLines(offer) {
  const { gold, minimumExperience, minimumArmyHealth, ghosts } = offer
  const status = rebuildStatus(offer)
  const lines = [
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
function ghostPrice(cost, resourceNames) {
  const parts = []
  for (const [resourceIndex, amount] of cost.entries()) {
    if (amount) {
      const name = resourceNames[resourceIndex]
      const resource = name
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
function ruinActions(offer, resourceNames) {
  const actions = []
  const recruitment = offer.ghosts?.recruitment ?? []
  for (const ghost of recruitment) {
    const { count, cost } = ghost
    const price = ghostPrice(cost ?? [], resourceNames)
    const offerIndex = actions.length
    const choice = {
      offerIndex,
      operation: RECRUIT_GHOSTS_OPERATION,
      selection: count,
      option: STANDARD_OPTION,
    }
    const messageKey =
      count > 1 ? 'caveBuilder.ghostRecruitMany' : 'caveBuilder.ghostRecruitOne'
    const label = {
      key: messageKey,
      values: { count, price },
    }
    const enabled = ghost.enabled === true
    actions.push({ choice, enabled, label })
  }
  for (const faction of offer.factions) {
    const offerIndex = actions.length
    const choice = {
      offerIndex,
      operation: REBUILD_OPERATION,
      selection: faction,
      option: STANDARD_OPTION,
    }
    const messageKey = FACTION_MESSAGES[faction] ?? 'caveBuilder.factionGoonks'
    const label = { key: messageKey }
    actions.push({ choice, enabled: offer.rebuilding, label })
  }
  return actions
}
export function ruinOffersView(context) {
  const { snapshot: builder, resourceNames } = context
  const offer = ruinOffer(builder)
  const introduction = builderIntroduction(context)
  const details = ruinLines(offer)
  const intro = [...introduction, ...details]
  const actions = ruinActions(offer, resourceNames)
  const buildings = []
  return { intro, buildings, actions }
}
