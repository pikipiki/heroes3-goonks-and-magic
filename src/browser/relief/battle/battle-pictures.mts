import { createLiveTexture } from './live-texture.mjs'
import type { BattleReading } from '../contracts/battle.types.mjs'
import type { BattlePictures } from './battle-pictures.types.mjs'

export function createBattlePictures(
  context: WebGL2RenderingContext,
): BattlePictures {
  const wrap = context.MIRRORED_REPEAT
  const landscape = createLiveTexture(context, { mipmaps: true, wrap })
  const obstacles = createLiveTexture(context)
  const marks = createLiveTexture(context, { mipmaps: true })
  const creatures = createLiveTexture(context)
  const effects = createLiveTexture(context)
  const scenery = createLiveTexture(context)

  function send(reading: BattleReading): void {
    landscape.send(reading.landscape)
    obstacles.send(reading.obstacles)
    marks.send(reading.marks)
    creatures.send(reading.creatures)

    if (reading.effects && !reading.spell) {
      effects.send(reading.effects)
    }

    if (reading.scenery) {
      scenery.send(reading.scenery.picture)
    }
  }

  return { landscape, obstacles, marks, creatures, effects, scenery, send }
}
