import { required } from '../../required-value.mjs'
import type { Chance } from './nature.types.mjs'
import type { Colour } from '../contracts/relief.types.mjs'

const COLOUR_CHANGE = 0.12

export function tintOf(
  chance: Chance,
  [redPart, green, blue]: Colour,
  change = COLOUR_CHANGE,
): Colour {
  const level = chance(1 - change, 1 + change)
  const half = change / 2
  const redLevel = redPart * level * chance(1 - half, 1 + half)
  const greenLevel = green * level * chance(1 - half, 1 + half)
  const blueLevel = blue * level * chance(1 - half, 1 + half)

  return [redLevel, greenLevel, blueLevel]
}

export function pickColour(chance: Chance, colours: readonly Colour[]): Colour {
  const index = Math.floor(chance() * colours.length)

  return required(colours[index], 'colour of the land')
}
