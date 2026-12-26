import { intactBuildingOffer } from './cave-builder-intact-offers.mjs'
import { builderIntroduction, ruinWarning } from './cave-builder-offers.mjs'
import { plainGameText } from './game-text.mjs'

import type { IntactBuildingOffer } from './cave-builder-intact-offers.types.mjs'
import type {
  BuilderOfferAction,
  BuilderOfferCard,
  BuilderOfferLine,
  BuilderOfferText,
  CaveBuilderOffersView,
  BuilderContext,
} from './cave-builder-view.types.mjs'
import type { Choice } from './cave-builder-page.types.mjs'

const DEMOLISH_OPERATION = 0
const FIGHT_OPERATION = 1
const STANDARD_OPTION = 0
const PAY_OCCUPANTS_OPTION = 1
const RECOVER_GRAIL_OPTION = 1
const GRAIL_BUILDING = 26

function detailsOf(
  offer: IntactBuildingOffer,
  warning: string,
): BuilderOfferLine[] {
  const { gold, minimumExperience, minimumArmyHealth, reason, occupation } =
    offer
  const lines: BuilderOfferLine[] = [
    { text: { key: 'caveBuilder.demolitionCost', values: { gold } } },
  ]

  if (minimumExperience || minimumArmyHealth) {
    const experience = Number(minimumExperience)
    const health = Number(minimumArmyHealth)
    lines.push({
      text: { key: 'caveBuilder.conditions', values: { experience, health } },
    })
  }

  const amounts = offer.salvage.map(
    ({ amount, material }) => `${amount} ${material}`,
  )
  const materials = amounts.join(', ')
  const salvage: BuilderOfferText = materials
    ? { key: 'caveBuilder.salvage', values: { materials } }
    : { key: 'caveBuilder.salvageNone' }
  lines.push({ text: salvage })

  if (warning) {
    const text = plainGameText(warning)
    lines.push({ text, warning: true })
  }

  if (reason) {
    const text = plainGameText(reason)
    lines.push({ text })
  }

  if (occupation) {
    const { occupants } = occupation
    lines.push({
      text: { key: 'caveBuilder.occupants', values: { occupants } },
    })
  }

  return lines
}

function actionsOf(
  offer: IntactBuildingOffer,
  name: string,
  firstIndex: number,
): BuilderOfferAction[] {
  const { selection, occupation, enabled, grailGold } = offer
  const actions: BuilderOfferAction[] = []

  function appendAction(
    order: Omit<Choice, 'offerIndex'>,
    available: boolean,
    label: BuilderOfferText,
  ): void {
    const offerIndex = firstIndex + actions.length
    const choice = { ...order, offerIndex }
    actions.push({ choice, enabled: available, label })
  }

  if (occupation) {
    const { evacuationGold, fightEnabled } = occupation
    appendAction(
      {
        operation: DEMOLISH_OPERATION,
        selection,
        option: PAY_OCCUPANTS_OPTION,
      },
      enabled,
      { key: 'caveBuilder.evacuate', values: { evacuationGold } },
    )
    appendAction(
      { operation: FIGHT_OPERATION, selection, option: STANDARD_OPTION },
      fightEnabled,
      { key: 'caveBuilder.fight' },
    )
  } else {
    appendAction(
      { operation: DEMOLISH_OPERATION, selection, option: STANDARD_OPTION },
      enabled,
      { key: 'caveBuilder.demolish', values: { name } },
    )
  }

  if (grailGold !== null) {
    appendAction(
      {
        operation: DEMOLISH_OPERATION,
        selection: GRAIL_BUILDING,
        option: RECOVER_GRAIL_OPTION,
      },
      true,
      { key: 'caveBuilder.grail', values: { grailGold } },
    )
  }

  return actions
}

export function intactOffersView(
  context: BuilderContext,
): CaveBuilderOffersView {
  const intro = builderIntroduction(context)
  const buildings: BuilderOfferCard[] = []
  const actions: readonly BuilderOfferAction[] = []
  const nativeBuildings = context.snapshot.buildings ?? []
  let firstIndex = 0

  for (const building of nativeBuildings) {
    const offer = intactBuildingOffer(building)
    const name = plainGameText(offer.name)
    const warning = ruinWarning(building, nativeBuildings)
    const lines = detailsOf(offer, warning)
    const cardActions = actionsOf(offer, name, firstIndex)

    buildings.push({ name, lines, actions: cardActions })
    firstIndex += cardActions.length
  }

  return { intro, buildings, actions }
}
