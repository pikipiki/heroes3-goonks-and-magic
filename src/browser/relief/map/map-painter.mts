import {
  createFinish,
  createFinishTargets,
  deleteFinishTargets,
} from '../graphics/finish.mjs'
import { createSceneSender } from '../graphics/scene-block.mjs'
import { createTarget, deleteTarget } from '../graphics/textures.mjs'
import { heroSpotIn } from './hero-spot.mjs'
import { createMapPitch, mapCamera } from './map-camera.mjs'
import { createMapGlide } from './map-glide.mjs'
import { heroLamps, mapLightAt } from './map-light.mjs'
import { packMap } from './map-packing.mjs'
import { createMapPasses } from './map-passes.mjs'
import { fadeThings, hidingThings } from './map-things.mjs'
import { createMapWorld } from './map-world.mjs'
import type {
  PixelSize,
  ReliefGraphics,
  ReliefPainter,
} from '../contracts/graphics.types.mjs'
import type { ReliefQuality, SceneMoment } from '../contracts/relief.types.mjs'
import type { MapPainterOptions, MapSurfaces } from './map-painter.types.mjs'

const SHARP_HEIGHT = 0.48
const SHARP_SPAN = 0.42
const RAYS_FROM = { x: 0.1, y: 1.2 }
const CENTRE = 'centre'
const SHADE_REDUCTION = 2

export function createMapPainter(
  graphics: ReliefGraphics,
  { read, onPicture }: MapPainterOptions,
): ReliefPainter {
  const { context } = graphics
  const world = createMapWorld(context)
  const drawMap = createMapPasses(graphics, world.pictures)
  const drawFinish = createFinish(graphics)
  const sendScene = createSceneSender(context)
  const glide = createMapGlide()
  const pitchOf = createMapPitch()
  let opacities: ReadonlyMap<number, number> = new Map()
  let isHidden = false
  let shownLevel = 0
  let surfaces: MapSurfaces | undefined

  function resize(size: PixelSize, quality: ReliefQuality): void {
    if (surfaces) {
      deleteFinishTargets(graphics, surfaces.targets)
      deleteTarget(context, surfaces.shade)
    }

    const width = Math.ceil(size.width / SHADE_REDUCTION)
    const height = Math.ceil(size.height / SHADE_REDUCTION)

    const targets = createFinishTargets(graphics, size, quality)
    const shade = createTarget(context, { width, height })

    surfaces = { targets, shade }
  }

  function paint({ time, elapsed, quality }: SceneMoment): void {
    const reading = read()

    if (!surfaces || !reading) {
      return
    }

    for (const packet of reading.packets) {
      world.receive(packet)
    }

    const { view, level, centre: target, corner, things } = world.read()

    if (level !== shownLevel) {
      shownLevel = level
      glide.forget()
    }

    glide.advance(elapsed)
    const centre = glide.follow(CENTRE, target)
    const standing = glide.move(things.standing)
    const { width, height } = context.canvas
    const { span, isWide, tilt } = reading
    const pitch = pitchOf({ isWide, isHidden, tilt, elapsed })
    const camera = mapCamera({ centre, span, aspect: width / height, pitch })
    const hiding = hidingThings(standing, camera)

    isHidden = hiding.size > 0
    opacities = fadeThings(standing, hiding, opacities, elapsed)

    const light = mapLightAt(reading.weekday)
    const lamps = heroLamps(standing)
    const isHigh = quality === 'high'
    const { targets, shade } = surfaces
    const { scene } = targets
    const { flat } = things
    const packed = packMap({ flat, standing, opacities, quality })
    const hero = heroSpotIn(standing, camera, scene)

    sendScene({ camera, light, lamps, time, isHigh })
    drawMap({
      scene,
      shade,
      light,
      corner,
      level,
      quality,
      hero,
      ...reading,
      ...packed,
    })
    drawFinish(targets, {
      night: light.night,
      sunColour: light.sunColour,
      sharpHeight: SHARP_HEIGHT,
      sharpSpan: SHARP_SPAN,
      raysFrom: RAYS_FROM,
    })
    onPicture({ view, centre: target, camera, standing, opacities })
  }

  return { resize, paint }
}
