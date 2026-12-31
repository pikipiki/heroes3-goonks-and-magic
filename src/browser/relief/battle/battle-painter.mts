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
import { createEffectReader, NO_EFFECT } from '../spells/effect-sight.mjs'
import { drawnSpell } from '../spells/spell-looks.mjs'
import { createSpellStage } from '../spells/spell-stage.mjs'
import { battleLightAt } from './battle-light.mjs'
import { createBattlePasses } from './battle-passes.mjs'
import { packTroops, showTroops } from './battle-troops.mjs'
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
  Lamp,
  ReliefQuality,
  SceneMoment,
  ScreenPoint,
  Vector,
} from '../contracts/relief.types.mjs'

const FOCUS_HEIGHT = 30
const SHARP_SPAN = 0.4
const KEPT_HEIGHT = 34
const KEPT_RADIUS = 46
const TORCH_NIGHT = 0.3
const GATE_TORCH: Lamp = {
  place: [464, 70, 323],
  reach: 300,
  colour: [3.6, 1.7, 0.5],
}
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
  const stage = createSpellStage()
  const readEffects = createEffectReader()
  let targets: FinishTargets | undefined

  function resize(size: PixelSize, quality: ReliefQuality): void {
    if (targets) {
      deleteFinishTargets(graphics, targets)
    }

    targets = createFinishTargets(graphics, size, quality, true)
  }

  function paint({ time, elapsed, tilt, quality }: SceneMoment): void {
    const seen = read()

    if (!targets || !seen) {
      return
    }

    const reading = { ...seen, spell: drawnSpell(seen.spell) }
    const { sight, screen, troops, kept } = reading
    const isSiege = reading.siege !== undefined
    const kind = reading.land
    const camera = battleCamera({
      screen,
      lean: tilt,
      sight,
      isSiege,
    })
    const daylight = battleLightAt(weekHour(reading.weekday), kind, isSiege)
    const spells = stage.follow(reading.spell, { time, quality })
    const light = stage.dimmed(daylight, time)
    const effects = reading.spell ? NO_EFFECT : readEffects(reading)
    const burning = [...stage.lamps(time), ...effects.lamps]
    const isTorchLit = isSiege && light.night > TORCH_NIGHT
    const lamps = isTorchLit ? [...burning, GATE_TORCH] : burning
    const standing = [...troops, ...(reading.scenery?.pieces ?? [])]
    const shown = showTroops(standing, reading, camera, opacities, elapsed)
    const isHigh = quality === 'high'

    const fighting = troops.filter(({ name }) => kept.includes(name))
    const target: Vector = [sight.x, 0, sight.y]
    const focus = projectPoint([sight.x, FOCUS_HEIGHT, sight.y], camera)
    const land = {
      target,
      kind,
      siege: reading.siege,
      isHigh,
      camera,
      kept: fighting.map(keptPlace),
    }

    onCamera(camera)
    sendScene({ camera, light, lamps, time, isHigh })
    const sprites = packTroops(shown, camera)
    const magic = { spells, cards: effects.cards }

    drawBattle(targets.scene, reading, light, land, sprites, magic)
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
