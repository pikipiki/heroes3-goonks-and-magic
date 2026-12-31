import { createNoisePicture } from '../graphics/noise-picture.mjs'
import { createProgram } from '../graphics/programs.mjs'
import { createSpriteList } from '../graphics/sprite-list.mjs'
import { createPicture, drawInto, readPicture } from '../graphics/textures.mjs'
import { createLiveTexture } from './live-texture.mjs'
import { createSiegePasses } from './siege-passes.mjs'
import { NUMBERS_PER_TROOP } from './battle-troops.mjs'
import {
  BATTLE_EFFECT_SHADER,
  BATTLE_GROUND_SHADER,
} from './shaders/battle-ground-shaders.mjs'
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

const UNITS = { noise: 0, landscape: 1, obstacles: 2, marks: 3, creatures: 1 }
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
  const { context, drawSquare } = graphics
  const ground = createProgram(context, BATTLE_GROUND_SHADER)
  const effect = createProgram(context, BATTLE_EFFECT_SHADER)
  const troop = createProgram(context, TROOP_SHADER)
  const shadow = createProgram(context, TROOP_SHADOW_SHADER)
  const beyond = createSpriteList(context, NUMBERS_PER_TROOP)
  const near = createSpriteList(context, NUMBERS_PER_TROOP)
  const siege = createSiegePasses(graphics)
  const wrap = context.MIRRORED_REPEAT
  const landscape = createLiveTexture(context, { mipmaps: true, wrap })
  const obstacles = createLiveTexture(context)
  const marks = createLiveTexture(context, { mipmaps: true })
  const creatures = createLiveTexture(context)
  const effects = createLiveTexture(context)
  const noise = createPicture(context, createNoisePicture(), {
    wrap: context.REPEAT,
  })

  function sendPictures(reading: BattleReading): void {
    landscape.send(reading.landscape)
    obstacles.send(reading.obstacles)
    marks.send(reading.marks)
    creatures.send(reading.creatures)

    if (reading.effects) {
      effects.send(reading.effects)
    }
  }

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

  function drawGround(): void {
    context.disable(context.BLEND)
    start(ground)
    bind(ground, 'u_landscape', UNITS.landscape, landscape)
    bind(ground, 'u_obstacles', UNITS.obstacles, obstacles)
    bind(ground, 'u_marks', UNITS.marks, marks)
    drawSquare()
  }

  function drawTroops(program: ReliefProgram, reading: BattleReading): void {
    const { width, height } = reading.creatures.picture

    start(program)
    bind(program, 'u_creatures', UNITS.creatures, creatures)
    context.uniform2f(program.locate('u_sheet'), width, height)
  }

  return (target, reading, light, sprites) => {
    const cast = battleShadow(light)

    sendPictures(reading)
    beyond.fill(sprites.beyond)
    near.fill(sprites.near)
    drawInto(context, target)
    drawGround()
    context.enable(context.BLEND)
    context.blendFunc(context.ONE, context.ONE_MINUS_SRC_ALPHA)
    siege.fill(reading.siege, sprites.fort)
    siege.drawShadows(cast)
    drawTroops(shadow, reading)
    context.uniform3f(shadow.locate('u_cast'), ...cast)
    beyond.draw()
    near.draw()
    drawTroops(troop, reading)
    beyond.draw()
    siege.draw()
    drawTroops(troop, reading)
    near.draw()

    if (reading.effects) {
      context.useProgram(effect.program)
      bind(effect, 'u_effects', 0, effects)
      drawSquare()
    }
  }
}
