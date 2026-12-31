import { spellLamps } from '../battle/battle-light.mjs'
import { effectBox, effectCards } from './effect-cards.mjs'
export const NO_EFFECT = { lamps: [], cards: new Float32Array(0) }
export function createEffectReader() {
  let version
  let sight = NO_EFFECT
  return ({ effects, effectPixels, strike }) => {
    if (!effects || !effectPixels) {
      version = undefined
      return NO_EFFECT
    }
    if (effects.version === version) {
      return sight
    }
    const frame = effectBox(effectPixels)
    version = effects.version
    sight = frame
      ? { lamps: spellLamps(effectPixels), cards: effectCards(frame, strike) }
      : NO_EFFECT
    return sight
  }
}
