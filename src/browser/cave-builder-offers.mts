import { MATERIALS } from './cave-builder-intact-offers.mjs'
import { plainGameText } from './game-text.mjs'

import type {
  BuilderContext,
  BuilderOfferLine,
} from './cave-builder-view.types.mjs'
import type { BuilderBuilding } from './engine/cave-builder-schema.mjs'

export const materials = MATERIALS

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
