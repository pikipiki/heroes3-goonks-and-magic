import { createNoisePicture } from '../graphics/noise-picture.mjs'
import { createPicture, readPicture } from '../graphics/textures.mjs'
const UNITS = { noise: 0, tiles: 1, ground: 2, shade: 3, sprites: 4 }
const WAVE_SIZES = {
  calm: 0.35,
  gentle: 1,
  strong: 1.9,
}
const MIST_CODES = {
  clouds: 0,
  black: 1,
  starfield: 2,
}
export function createMapBindings(context, pictures) {
  const noise = createPicture(context, createNoisePicture(), {
    wrap: context.REPEAT,
  })
  function start(program, { corner, mist: mode, waves }) {
    const code = MIST_CODES[mode]
    const waveSize = WAVE_SIZES[waves]
    const place = program.locate('u_window')
    context.useProgram(program.program)
    readPicture(context, program, 'u_noise', UNITS.noise, noise)
    readPicture(context, program, 'u_tiles', UNITS.tiles, pictures.tiles)
    context.uniform4f(place, corner.x, corner.y, code, waveSize)
  }
  function useSprites(program) {
    pictures.bindSprites(UNITS.sprites)
    context.uniform1i(program.locate('u_sprites'), UNITS.sprites)
  }
  function useGround(program) {
    readPicture(context, program, 'u_ground', UNITS.ground, pictures.ground)
  }
  function useShade(program, { shade, scene }) {
    readPicture(context, program, 'u_shade', UNITS.shade, shade.texture)
    context.uniform2f(program.locate('u_size'), scene.width, scene.height)
  }
  function useHero(program, { hero }) {
    const place = program.locate('u_hero')
    context.uniform3f(place, hero.across, hero.upward, hero.radius)
  }
  return { start, useSprites, useGround, useHero, useShade }
}
