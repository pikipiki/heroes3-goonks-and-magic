import {
  createFinish,
  createFinishTargets,
  deleteFinishTargets,
} from '../graphics/finish.mjs'
import { createSceneSender } from '../graphics/scene-block.mjs'
import { weekHour } from '../maths/week-hour.mjs'
import { projectPoint } from '../maths/projection.mjs'
import { battleCamera } from './battle-camera.mjs'
import { dotVector } from '../nature/vectors.mjs'
import { battleLightAt, spellLamps } from './battle-light.mjs'
import { createBattlePasses } from './battle-passes.mjs'
import { packTroops, showTroops } from './battle-troops.mjs'
import { packPieces, showPieces } from './siege-drawing.mjs'
import { isBehindWall, siegePieces } from './siege-pieces.mjs'
import type {
  BattlePainterOptions,
  TroopOpacities,
} from './battle-drawing.types.mjs'
import type { KeptPlace } from './land-passes.types.mjs'
import type { BattleTroop } from '../contracts/battle.types.mjs'
import type {
  FinishTargets,
  PixelSize,
  ReliefGraphics,
  ReliefPainter,
} from '../contracts/graphics.types.mjs'
import type {
  CameraFrame,
  DayLight,
  ReliefQuality,
  SceneMoment,
  ScreenPoint,
  Vector,
} from '../contracts/relief.types.mjs'

const FOCUS_HEIGHT = 30
const SHARP_SPAN = 0.4
const KEPT_HEIGHT = 34
const KEPT_RADIUS = 46
const RAYS = { spread: 0.8, height: 1.05 }

function keptPlace({ foot }: BattleTroop): KeptPlace {
  const place: Vector = [foot.x, KEPT_HEIGHT, foot.y]

  return { place, radius: KEPT_RADIUS }
}

function raysFrom(
  { right }: CameraFrame,
  { towardsSun }: DayLight,
): ScreenPoint {
  const across = 1 / 2 + dotVector(right, towardsSun) * RAYS.spread

  return { x: across, y: RAYS.height }
}

export function createBattlePainter(
  graphics: ReliefGraphics,
  { read, onCamera }: BattlePainterOptions,
): ReliefPainter {
  const { context } = graphics
  const drawBattle = createBattlePasses(graphics)
  const drawFinish = createFinish(graphics)
  const sendScene = createSceneSender(context)
  const opacities: TroopOpacities = new Map()
  let targets: FinishTargets | undefined

  function resize(size: PixelSize, quality: ReliefQuality): void {
    if (targets) {
      deleteFinishTargets(graphics, targets)
    }

    targets = createFinishTargets(graphics, size, quality, true)
  }

  function paint({ time, elapsed, tilt, quality }: SceneMoment): void {
    const reading = read()

    if (!targets || !reading) {
      return
    }

    const { sight, screen, troops, kept } = reading
    const isSiege = reading.siege !== undefined
    const kind = reading.land
    const camera = battleCamera({
      screen,
      lean: tilt,
      sight,
      isSiege,
    })
    const light = battleLightAt(weekHour(reading.weekday), kind, isSiege)
    const lamps = spellLamps(reading.effectPixels)
    const standing = [...troops, ...(reading.scenery?.pieces ?? [])]
    const shown = showTroops(standing, kept, camera, opacities, elapsed)
    const cells = reading.siege?.cells ?? []
    const beyond = shown.filter(({ troop }) => isBehindWall(troop.foot, cells))
    const near = shown.filter((troop) => !beyond.includes(troop))
    const hidden = troops.filter(({ foot }) => isBehindWall(foot, cells))
    const walls = reading.siege ? siegePieces(cells) : []
    const fort = showPieces(walls, hidden, kept, camera, opacities, elapsed)
    const isHigh = quality === 'high'

    const fighting = troops.filter(({ name }) => kept.includes(name))
    const target: Vector = [sight.x, 0, sight.y]
    const focus = projectPoint([sight.x, FOCUS_HEIGHT, sight.y], camera)
    const land = {
      target,
      kind,
      isSiege,
      isHigh,
      camera,
      kept: fighting.map(keptPlace),
    }

    onCamera(camera)
    sendScene({ camera, light, lamps, time, isHigh })
    drawBattle(targets.scene, reading, light, land, {
      beyond: packTroops(beyond, camera),
      near: packTroops(near, camera),
      fort: packPieces(fort),
    })
    drawFinish(targets, {
      night: light.night,
      sunColour: light.sunColour,
      sharpHeight: 1 - focus.y,
      sharpSpan: SHARP_SPAN,
      raysFrom: raysFrom(camera, light),
    })
  }

  return { resize, paint }
}
