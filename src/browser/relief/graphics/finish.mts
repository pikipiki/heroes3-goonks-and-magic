import { createProgram } from './programs.mjs'
import {
  BLUR_SHADER,
  PICTURE_SHADER,
  RAYS_SHADER,
} from './shaders/finish-shaders.mjs'
import {
  createTarget,
  deleteTarget,
  drawInto,
  dropDepth,
  readPicture,
} from './textures.mjs'
import type {
  DrawFinish,
  FinishLook,
  FinishTargets,
  PixelSize,
  ReliefGraphics,
  RenderTarget,
} from '../contracts/graphics.types.mjs'
import type { ReliefQuality } from '../contracts/relief.types.mjs'

const SOFT_REDUCTION = 4
const NEAR_REDUCTION = 8
const FAR_REDUCTION = 32
const SMALLEST_PART = 8
const FIRST_BLUR = 1.4
const SECOND_BLUR = 2.2
const NEAR_BLUR = 1.5
const FAR_BLUR = 1.2
const RAY_BLUR = 2
const HALO_LEVEL = 0.85
const RAY_STRENGTH = 0.06
const EDGE_WIDTH = 0.8
const SOFT_UNIT = 1
const NEAR_UNIT = 2
const FAR_UNIT = 3
const RAY_UNIT = 4

export function createFinishTargets(
  { context, brightFormat }: ReliefGraphics,
  size: PixelSize,
  quality: ReliefQuality,
  hasDepth = false,
): FinishTargets {
  function part(reduction: number, isDeep = false): RenderTarget {
    const width = Math.floor(size.width / reduction)
    const height = Math.floor(size.height / reduction)
    const reduced = {
      width: Math.max(SMALLEST_PART, width),
      height: Math.max(SMALLEST_PART, height),
    }

    return createTarget(context, reduced, {
      format: brightFormat,
      hasDepth: isDeep,
    })
  }

  const rays = quality === 'high' ? part(SOFT_REDUCTION) : undefined

  const scene = part(1, hasDepth)
  const soft = part(SOFT_REDUCTION)
  const spare = part(SOFT_REDUCTION)
  const nearHalo = part(NEAR_REDUCTION)
  const nearSpare = part(NEAR_REDUCTION)
  const farHalo = part(FAR_REDUCTION)
  const farSpare = part(FAR_REDUCTION)

  return { scene, soft, spare, nearHalo, nearSpare, farHalo, farSpare, rays }
}

export function deleteFinishTargets(
  { context }: ReliefGraphics,
  { rays, ...others }: FinishTargets,
): void {
  for (const target of Object.values(others)) {
    deleteTarget(context, target)
  }

  if (rays) {
    deleteTarget(context, rays)
  }
}

function createShow({
  context,
  drawSquare,
  wideColours,
}: ReliefGraphics): DrawFinish {
  const showing = createProgram(context, PICTURE_SHADER)

  return (targets, look) => {
    const { scene, soft, nearHalo, farHalo, rays } = targets
    const [redPart, green, blue] = look.sunColour
    const { locate } = showing

    context.useProgram(showing.program)
    drawInto(context, undefined)
    readPicture(context, showing, 'u_scene', 0, scene.texture)
    readPicture(context, showing, 'u_soft', SOFT_UNIT, soft.texture)
    readPicture(context, showing, 'u_nearHalo', NEAR_UNIT, nearHalo.texture)
    readPicture(context, showing, 'u_farHalo', FAR_UNIT, farHalo.texture)
    readPicture(context, showing, 'u_rays', RAY_UNIT, (rays ?? soft).texture)
    context.uniform3f(
      locate('u_rayColour'),
      redPart * RAY_STRENGTH,
      green * RAY_STRENGTH,
      blue * RAY_STRENGTH,
    )
    context.uniform2f(
      locate('u_pixel'),
      EDGE_WIDTH / scene.width,
      EDGE_WIDTH / scene.height,
    )
    context.uniform1f(locate('u_high'), rays ? 1 : 0)
    context.uniform1f(locate('u_wide'), wideColours ? 1 : 0)
    context.uniform1f(locate('u_night'), look.night)
    context.uniform1f(locate('u_sharpHeight'), look.sharpHeight)
    context.uniform1f(locate('u_sharpSpan'), look.sharpSpan)
    drawSquare()
  }
}

export function createFinish(graphics: ReliefGraphics): DrawFinish {
  const { context, drawSquare } = graphics
  const blurring = createProgram(context, BLUR_SHADER)
  const shining = createProgram(context, RAYS_SHADER)
  const show = createShow(graphics)

  function blur(
    from: RenderTarget,
    spare: RenderTarget,
    into: RenderTarget,
    width: number,
    least = 0,
  ): void {
    context.useProgram(blurring.program)
    drawInto(context, spare)
    readPicture(context, blurring, 'u_picture', 0, from.texture)
    context.uniform2f(blurring.locate('u_step'), width / spare.width, 0)
    context.uniform1f(blurring.locate('u_least'), least)
    drawSquare()
    drawInto(context, into)
    readPicture(context, blurring, 'u_picture', 0, spare.texture)
    context.uniform2f(blurring.locate('u_step'), 0, width / into.height)
    context.uniform1f(blurring.locate('u_least'), 0)
    drawSquare()
  }

  function shine(
    { soft, spare }: FinishTargets,
    rays: RenderTarget,
    { raysFrom }: FinishLook,
  ): void {
    context.useProgram(shining.program)
    drawInto(context, rays)
    readPicture(context, shining, 'u_picture', 0, soft.texture)
    context.uniform2f(shining.locate('u_from'), raysFrom.x, raysFrom.y)
    drawSquare()
    blur(rays, spare, rays, RAY_BLUR)
  }

  return (targets, look) => {
    const { scene, soft, spare, nearHalo, nearSpare } = targets

    dropDepth(context, scene)
    context.disable(context.BLEND)
    blur(scene, spare, soft, FIRST_BLUR)

    if (targets.rays) {
      blur(soft, spare, soft, SECOND_BLUR)
    }

    blur(soft, nearSpare, nearHalo, NEAR_BLUR, HALO_LEVEL)
    blur(nearHalo, targets.farSpare, targets.farHalo, FAR_BLUR)

    if (targets.rays) {
      shine(targets, targets.rays, look)
    }

    show(targets, look)
  }
}
