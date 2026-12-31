import { createNoisePicture } from '../graphics/noise-picture.mjs'
import { createProgram } from '../graphics/programs.mjs'
import { createSpriteList } from '../graphics/sprite-list.mjs'
import { createPicture, drawInto, readPicture } from '../graphics/textures.mjs'
import { createBattlePictures } from './battle-pictures.mjs'
import { createSpellPasses } from '../spells/spell-passes.mjs'
import { createGroundPass } from './ground-pass.mjs'
import { NUMBERS_PER_TROOP } from './battle-troops.mjs'
import {
  TROOP_SHADER,
  TROOP_SHADOW_SHADER,
} from './shaders/battle-troop-shaders.mjs'
import type { LiveTexture, DrawBattle } from './battle-drawing.types.mjs'
import type { BattleReading } from '../contracts/battle.types.mjs'
import type {
  ReliefGraphics,
  ReliefProgram,
  RenderTarget,
} from '../contracts/graphics.types.mjs'
import type { DayLight } from '../contracts/relief.types.mjs'

const UNITS = { noise: 0, creatures: 1, scenery: 2 }
const LOWEST_SUN = 0.5
const SHADOW_STRETCH = 0.62
const SHADOW_DARKNESS = { day: 0.58, night: 0.4 }

export function battleShadow({
  towardsSun,
  night,
}: DayLight): readonly [number, number, number] {
  const [across, upward, away] = towardsSun
  const stretch = SHADOW_STRETCH / Math.max(upward, LOWEST_SUN)
  const { day: byDay, night: atNight } = SHADOW_DARKNESS

  return [-across * stretch, -away * stretch, byDay + (atNight - byDay) * night]
}

export function createBattlePasses(graphics: ReliefGraphics): DrawBattle {
  const { context } = graphics
  const troop = createProgram(context, TROOP_SHADER)
  const shadow = createProgram(context, TROOP_SHADOW_SHADER)
  const troops = createSpriteList(context, NUMBERS_PER_TROOP)
  const pictures = createBattlePictures(context)
  const noise = createPicture(context, createNoisePicture(), {
    wrap: context.REPEAT,
  })

  const ground = createGroundPass(graphics, noise)
  const magic = createSpellPasses(context, noise)
  let isWarm = false

  function bind(
    program: ReliefProgram,
    name: string,
    unit: number,
    { texture }: LiveTexture,
  ): void {
    readPicture(context, program, name, unit, texture)
  }

  function start(program: ReliefProgram): void {
    context.useProgram(program.program)
    readPicture(context, program, 'u_noise', UNITS.noise, noise)
  }

  function drawTroops(program: ReliefProgram, reading: BattleReading): void {
    const { width, height } = reading.creatures.picture
    const { creatures, scenery } = pictures
    const objects = reading.scenery ? scenery : creatures
    const { picture } = reading.scenery?.picture ?? reading.creatures

    start(program)
    bind(program, 'u_creatures', UNITS.creatures, creatures)
    bind(program, 'u_scenery', UNITS.scenery, objects)
    context.uniform2f(program.locate('u_sheet'), width, height)
    context.uniform2f(
      program.locate('u_scenerySheet'),
      picture.width,
      picture.height,
    )
  }

  return (target, reading, light, view, sprites, { spells, cards }) => {
    const cast = battleShadow(light)

    pictures.send(reading)
    troops.fill(sprites)
    ground.follow(view, light)
    drawInto(context, target)
    ground.draw(view, pictures)
    context.enable(context.BLEND)
    context.blendFunc(context.ONE, context.ONE_MINUS_SRC_ALPHA)
    drawTroops(shadow, reading)
    context.uniform3f(shadow.locate('u_cast'), ...cast)
    troops.draw()
    drawTroops(troop, reading)

    if (reading.siege) {
      context.depthFunc(context.GREATER)
      context.uniform1f(troop.locate('u_behind'), 1)
      troops.draw()
      context.depthFunc(context.LEQUAL)
    }

    context.uniform1f(troop.locate('u_behind'), 0)
    context.depthMask(spells !== undefined)
    troops.draw()
    context.depthMask(false)

    if (!isWarm) {
      magic.warm()
      isWarm = true
    }

    if (spells) {
      magic.draw(spells)
    }

    if (cards.length > 0) {
      magic.drawCards(cards, pictures.effects.texture)
    }

    context.disable(context.DEPTH_TEST)
    context.depthMask(true)
  }
}
