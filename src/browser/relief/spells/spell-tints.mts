import type { Colour } from '../contracts/relief.types.mjs'
import type { SpellTint } from './spells.types.mjs'

const DARK_SHARE = 0.1
const BRIGHT = { share: 0.35, white: 1.4 }
const FIXED_TINTS: Partial<Record<SpellTint, Colour>> = {
  stone: [0.2, 0.16, 0.12],
  smoke: [0.11, 0.095, 0.085],
}

export function tintOf(colour: Colour, tint: SpellTint): Colour {
  const [redPart, green, blue] = colour
  const fixed = FIXED_TINTS[tint]

  if (fixed) {
    return fixed
  }

  if (tint === 'dark') {
    return [redPart * DARK_SHARE, green * DARK_SHARE, blue * DARK_SHARE]
  }

  if (tint === 'bright') {
    const { share, white } = BRIGHT

    return [
      redPart * share + white,
      green * share + white,
      blue * share + white,
    ]
  }

  return colour
}
