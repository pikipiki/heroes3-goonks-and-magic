import {
  createFinish,
  createFinishTargets,
  deleteFinishTargets,
} from '../graphics/finish.mjs'
import { createSceneSender } from '../graphics/scene-block.mjs'
import { weekHour } from '../maths/week-hour.mjs'
import { battleCamera } from './battle-camera.mjs'
import { battleLightAt, spellLamps } from './battle-light.mjs'
import { createBattlePasses } from './battle-passes.mjs'
import { packTroops, showTroops } from './battle-troops.mjs'
import { packPieces, showPieces } from './siege-drawing.mjs'
import { isBehindWall, siegePieces } from './siege-pieces.mjs'
import { isAboveWall, widePieces } from './siege-wide.mjs'
import type {
  BattlePainterOptions,
  TroopOpacities,
} from './battle-drawing.types.mjs'
import type {
  FinishTargets,
  PixelSize,
  ReliefGraphics,
  ReliefPainter,
} from '../contracts/graphics.types.mjs'
import type {
  CameraFrame,
  ReliefQuality,
  SceneMoment,
} from '../contracts/relief.types.mjs'

const SHARP_HEIGHT = 0.45
const SHARP_SPAN = 0.4
const RAYS_FROM = { x: 0.8, y: 1.2 }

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

    targets = createFinishTargets(graphics, size, quality)
  }

  function paint({ time, elapsed, tilt, quality }: SceneMoment): void {
    const reading = read()

    if (!targets || !reading) {
      return
    }

    const { width, height } = context.canvas
    const { zoom, isWide, troops, kept } = reading
    const aspect = width / height
    const camera = battleCamera({ aspect, lean: tilt, zoom, isWide })
    const light = battleLightAt(weekHour(reading.weekday))
    const lamps = spellLamps(reading.effectPixels)
    const standing = [...troops, ...(reading.scenery?.pieces ?? [])]
    const shown = showTroops(standing, kept, camera, opacities, elapsed)
    const cells = reading.siege?.cells ?? []
    const isBeyond = isWide ? isAboveWall : isBehindWall
    const beyond = shown.filter(({ troop }) => isBeyond(troop.foot, cells))
    const near = shown.filter((troop) => !beyond.includes(troop))
    const hidden = beyond.map(({ troop }) => troop)
    const guarded = hidden.filter(({ name }) => kept.includes(name))
    const drawn = reading.siege?.drawn
    const pieces = drawn ? widePieces(drawn) : siegePieces(cells)
    const walls = reading.siege ? pieces : []
    const fort = showPieces(walls, guarded, camera, opacities, elapsed)
    const isHigh = quality === 'high'

    onCamera(camera)
    sendScene({ camera, light, lamps, time, isHigh })
    drawBattle(targets.scene, reading, light, {
      beyond: packTroops(beyond),
      near: packTroops(near),
      fort: packPieces(fort),
    })
    drawFinish(targets, {
      night: light.night,
      sunColour: light.sunColour,
      sharpHeight: SHARP_HEIGHT,
      sharpSpan: SHARP_SPAN,
      raysFrom: RAYS_FROM,
    })
  }

  return { resize, paint }
}
