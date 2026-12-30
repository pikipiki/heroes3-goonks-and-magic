import { createEnlarge } from '../graphics/enlarge.mjs'
import {
  createFinish,
  createFinishTargets,
  deleteFinishTargets,
} from '../graphics/finish.mjs'
import { createSceneSender } from '../graphics/scene-block.mjs'
import { projectPoint } from '../maths/projection.mjs'
import { weekHour } from '../maths/week-hour.mjs'
import { townCamera } from './town-camera.mjs'
import { townLightAt } from './town-light.mjs'
import { createTownGrowth } from './town-growth.mjs'
import { createTownPasses } from './town-passes.mjs'
import { buildAtlas, loadBuildings, loadGround } from './town-pictures.mjs'
import { lampsOf, planTown } from './town-plan.mjs'
import { sparksOf } from './town-sparks.mjs'
import {
  createLandTextures,
  createTownTextures,
  deleteTownTextures,
} from './town-textures.mjs'
import type { TownPainterOptions } from './town-painter.types.mjs'
import type {
  FinishLook,
  FinishTargets,
  PixelSize,
  ReliefGraphics,
  ReliefPainter,
} from '../contracts/graphics.types.mjs'
import type {
  ReliefQuality,
  SceneMoment,
  ScreenPoint,
} from '../contracts/relief.types.mjs'
import type {
  TownReading,
  TownScene,
  TownTextures,
} from '../contracts/town.types.mjs'

const SHARP_SPAN = 0.42
const SUN_DISTANCE = 1e6
const HIDDEN_SUN: ScreenPoint = { x: 0.1, y: 1.25 }
const LOWEST_AWAY = 0.2
const SUN_LIMITS = { left: -0.4, right: 1.4, bottom: 0.2, top: 1.3 }
const SWAY = { size: 0.3, across: 0.42, upward: 0.31, flatness: 0.6 }

function between(value: number, least: number, most: number): number {
  return Math.min(most, Math.max(least, value))
}

export function lookOf({ camera, light, items }: TownScene): FinishLook {
  const [across, upward, away] = light.towardsSun
  const middle = items.find(({ site }) => site === 'villageHall')
  const target = middle?.place ?? [0, 0, SUN_DISTANCE]
  const sharpPoint = projectPoint([0, 0, target[2]], camera)
  const sunPoint = projectPoint(
    [across * SUN_DISTANCE, upward * SUN_DISTANCE, away * SUN_DISTANCE],
    camera,
  )
  const sunPlace = {
    x: between(sunPoint.x, SUN_LIMITS.left, SUN_LIMITS.right),
    y: between(1 - sunPoint.y, SUN_LIMITS.bottom, SUN_LIMITS.top),
  }

  const sharpHeight = 1 - sharpPoint.y
  const raysFrom = away > LOWEST_AWAY ? sunPlace : HIDDEN_SUN

  return {
    night: light.night,
    sunColour: light.sunColour,
    sharpHeight,
    sharpSpan: SHARP_SPAN,
    raysFrom,
  }
}

export function leanOf(
  { tilt, time }: SceneMoment,
  isCalm: boolean,
): ScreenPoint {
  if (isCalm) {
    return tilt
  }

  const across = Math.sin(time * SWAY.across) * SWAY.size
  const upward = Math.sin(time * SWAY.upward + 1) * SWAY.size * SWAY.flatness
  const lean: ScreenPoint = { x: tilt.x + across, y: tilt.y + upward }

  return lean
}

function artKeysOf({ buildings }: TownReading): readonly string[] {
  const artKeys = new Set(buildings.map(({ artKey }) => artKey))

  const orderedKeys = [...artKeys].sort()

  return orderedKeys
}

export async function createTownPainter(
  graphics: ReliefGraphics,
  { files, scenery, read, isCalm }: TownPainterOptions,
): Promise<ReliefPainter> {
  const { context } = graphics
  const ground = await loadGround(files)
  const enlarge = createEnlarge(graphics)
  const drawTown = createTownPasses(graphics)
  const drawFinish = createFinish(graphics)
  const growth = createTownGrowth()
  const sendScene = createSceneSender(context)
  let targets: FinishTargets | undefined
  let shownKeys = artKeysOf(read())

  async function load(artKeys: readonly string[]): Promise<TownTextures> {
    const pictures = await loadBuildings(artKeys, files)

    return createTownTextures(
      graphics,
      enlarge,
      buildAtlas(pictures, ground.cliff),
      scenery,
    )
  }

  let town = await load(shownKeys)
  const land = createLandTextures(graphics, enlarge, ground)

  async function change(artKeys: readonly string[]): Promise<void> {
    shownKeys = artKeys
    const next = await load(artKeys)

    if (shownKeys === artKeys) {
      deleteTownTextures(graphics, town)
      town = next
    } else {
      deleteTownTextures(graphics, next)
    }
  }

  function followBuildings(reading: TownReading): void {
    const artKeys = artKeysOf(reading)

    if (artKeys.join() !== shownKeys.join()) {
      void change(artKeys).catch(console.error)
    }
  }

  function describe(reading: TownReading, moment: SceneMoment): TownScene {
    const { width, height } = context.canvas
    const lean = leanOf(moment, isCalm)
    const items = planTown(reading.buildings, scenery, town.areas)
    const camera = townCamera({ aspect: width / height, lean })
    const light = townLightAt(weekHour(reading.weekday))
    const lamps = lampsOf(items, scenery)

    return { camera, light, lamps, items }
  }

  function resize(size: PixelSize, quality: ReliefQuality): void {
    if (targets) {
      deleteFinishTargets(graphics, targets)
    }

    targets = createFinishTargets(graphics, size, quality)
  }

  function paint(moment: SceneMoment): void {
    if (!targets) {
      return
    }

    const { time } = moment
    const reading = read()

    followBuildings(reading)
    const scene = describe(reading, moment)
    const { items } = scene
    const states = growth.step(items, reading.hovered, moment.elapsed)
    const frame = { scene, states }
    const sparks = sparksOf(scene, scenery, time)

    const isHigh = moment.quality === 'high'

    sendScene({ ...scene, time, isHigh })
    drawTown(targets.scene, frame, { land, town }, sparks)
    drawFinish(targets, lookOf(scene))
  }

  return { resize, paint }
}
