import { createNoisePicture } from '../graphics/noise-picture.mjs'
import { createProgram } from '../graphics/programs.mjs'
import { createSpriteList } from '../graphics/sprite-list.mjs'
import { createPicture, readPicture } from '../graphics/textures.mjs'
import { createLiveTexture } from './live-texture.mjs'
import { SIEGE_SHADER, SIEGE_SHADOW_SHADER } from './shaders/siege-shaders.mjs'
import { NUMBERS_PER_PIECE, SIEGE_SHEET } from '../../battle-siege-space.mjs'
import type { SiegePasses } from './battle-drawing.types.mjs'
import type {
  PixelSize,
  ReliefGraphics,
  ReliefProgram,
} from '../contracts/graphics.types.mjs'
import type { SiegeReading } from '../contracts/siege.types.mjs'

const NOISE_UNIT = 0
const FORT_UNIT = 1

export function createSiegePasses({ context }: ReliefGraphics): SiegePasses {
  const fort = createProgram(context, SIEGE_SHADER)
  const shadow = createProgram(context, SIEGE_SHADOW_SHADER)
  const list = createSpriteList(context, NUMBERS_PER_PIECE)
  const sheet = createLiveTexture(context)
  const noise = createPicture(context, createNoisePicture(), {
    wrap: context.REPEAT,
  })

  let sheetSize: PixelSize = SIEGE_SHEET

  function fill(siege: SiegeReading | undefined, pieces: Float32Array): void {
    if (siege) {
      const { width, height } = siege.picture.picture

      sheetSize = { width, height }
      sheet.send(siege.picture)
    }

    list.fill(pieces)
  }

  function start(program: ReliefProgram): void {
    const { width, height } = sheetSize

    context.useProgram(program.program)
    readPicture(context, program, 'u_noise', NOISE_UNIT, noise)
    readPicture(context, program, 'u_fort', FORT_UNIT, sheet.texture)
    context.uniform2f(program.locate('u_sheet'), width, height)
  }

  function drawShadows(cast: readonly [number, number, number]): void {
    start(shadow)
    context.uniform3f(shadow.locate('u_cast'), ...cast)
    list.draw()
  }

  function draw(): void {
    start(fort)
    list.draw()
  }

  return { fill, drawShadows, draw }
}
