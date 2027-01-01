import { createProgram } from '../../graphics/programs.mjs'
import { createSpriteList } from '../../graphics/sprite-list.mjs'
import { readPicture } from '../../graphics/textures.mjs'
import { createArtLibrary } from './art-library.mjs'
import { artFrames, artNumbers, NUMBERS_PER_ART } from './art-places.mjs'
import { openGameArchive } from './game-archive.mjs'
import { SPELL_ART_SHADER } from './spell-art-shader.mjs'
import type { DrawArts, FindSheet, GameFiles } from './spell-art.types.mjs'

const NOISE_UNIT = 0
const ART_UNIT = 1

function noSheet(): undefined {
  return undefined
}

function createFinder(
  context: WebGL2RenderingContext,
  files: GameFiles | undefined,
): FindSheet {
  return files ? createArtLibrary(context, openGameArchive(files)) : noSheet
}

export function createArtPass(
  context: WebGL2RenderingContext,
  noise: WebGLTexture,
  files: GameFiles | undefined,
): DrawArts {
  const program = createProgram(context, SPELL_ART_SHADER)
  const sprites = createSpriteList(context, NUMBERS_PER_ART)
  const findSheet = createFinder(context, files)

  return (arts) => {
    for (const staged of arts) {
      const sheet = findSheet(staged.drawing.file)

      const frames = sheet && artFrames(sheet, staged.age)
      const latest = frames ? frames.next + 1 : sheet?.painted()

      if (latest === sheet?.painted()) {
        sheet?.advance()
      }

      if (frames) {
        sprites.fill(new Float32Array(artNumbers(staged, sheet, frames)))
        context.useProgram(program.program)
        readPicture(context, program, 'u_noise', NOISE_UNIT, noise)
        readPicture(context, program, 'u_art', ART_UNIT, sheet.texture)
        sprites.draw()
      }
    }
  }
}
