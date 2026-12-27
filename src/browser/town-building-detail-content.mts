import {
  describeCreaturePortrait,
  paintCreaturePortrait,
} from './creature-portraits.mjs'
import { getLanguage } from './locale-state.mjs'
import {
  constructionReason,
  descriptionOf,
  displayName,
  localName,
  nextBuildingPrerequisite,
  turnReason,
} from './town-building-model.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type {
  TownBuildingBenefit,
  TownBuildingDetailBlocker,
  TownBuildingDetailProps,
} from '../components/town/TownBuildingDetail/TownBuildingDetail.types.js'
import type { BuildingArtwork } from './town-building-artwork.mjs'
import type {
  BuildingCard,
  ConstructionBuilding,
  ConstructionState,
  ConstructionView,
} from './town-building-model.mjs'

const BASE_GROWTH: Readonly<Record<string, number>> = {
  citadel: 50,
  castle: 100,
}
const CONSTRUCTED_TODAY = 5

function effectsFor(building: BuildingCard): readonly string[] {
  const variants = building.variants ?? [building]
  const descriptions = variants.map(descriptionOf)
  const effects = descriptions.filter((description) => description !== '')

  const uniqueEffects = new Set(effects)

  return [...uniqueEffects]
}

export function buildingBlockReason(
  { turn }: ConstructionState,
  building: ConstructionBuilding,
): string {
  if (building.built) {
    return ''
  }

  if (!building.allowed) {
    return constructionReason(building)
  }

  return turn ? '' : turnReason()
}

function blockerFor(
  { project }: ConstructionView,
  state: ConstructionState,
  building: ConstructionBuilding,
): TownBuildingDetailBlocker | undefined {
  const language = getLanguage()
  const prerequisite = nextBuildingPrerequisite(state, building)
  if (prerequisite) {
    const instruction = readMessage('buildingDetail.prerequisite', language)
    const buildingName = displayName(prerequisite)

    return { kind: 'prerequisite', instruction, buildingName }
  }

  const reason = buildingBlockReason(state, building)
  if (!reason) {
    return undefined
  }

  const canResumeTomorrow =
    project !== null && building.state === CONSTRUCTED_TODAY
  const instruction = canResumeTomorrow
    ? readMessage('buildingDetail.resumeTomorrow', language)
    : reason

  return { kind: 'reason', instruction, buildingName: '' }
}

function benefitFor({
  unlocksCreature,
  key: buildingKey,
}: ConstructionBuilding): TownBuildingBenefit | undefined {
  const language = getLanguage()
  if (unlocksCreature) {
    const portrait = describeCreaturePortrait(unlocksCreature, undefined)
    const name = unlocksCreature.name ?? ''
    const label = readMessage('buildingDetail.creatureLocked', language)

    return { kind: 'creature', name, label, portrait }
  }

  const growth = BASE_GROWTH[localName(buildingKey)]
  if (!growth) {
    return undefined
  }

  const label = readMessage('buildingDetail.growth', language)
  const amount = `+${growth} %`

  return { kind: 'growth', label, amount }
}

export function buildingDetailContent(
  artwork: BuildingArtwork,
  view: ConstructionView,
  state: ConstructionState,
  building: BuildingCard,
): TownBuildingDetailProps {
  const title = displayName(building)
  const artworkUrl = artwork.pictureURL(state, building)
  const effects = effectsFor(building)
  const benefit = benefitFor(building)
  const blocker = blockerFor(view, state, building)
  const language = getLanguage()
  const effectsHeading = readMessage('buildingDetail.variants', language)
  const wrapsBenefits =
    !building.built && (benefit !== undefined || effects.length > 0)
  const heading = building.unlocksCreature
    ? 'buildingDetail.unlocks'
    : 'buildingDetail.afterBuild'
  const benefitHeading = wrapsBenefits ? readMessage(heading, language) : ''

  return {
    title,
    artworkUrl,
    effects,
    effectsHeading,
    benefit,
    benefitHeading,
    blocker,
    paintCanvas: paintCreaturePortrait,
  }
}
