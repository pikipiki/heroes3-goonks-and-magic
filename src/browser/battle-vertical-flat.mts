import { paintVerticalFortifications } from './battle-siege.mjs'
import { paintActiveStack, paintSelection } from './battle-vertical-marks.mjs'
import { siegePictures } from './engine/engine-pictures.mjs'
import type { FlatBattle, ShownSize } from './battle-vertical-flat.types.mjs'
import type {
  UnitArea,
  VerticalProjection,
} from './battle-vertical-geometry.mjs'
import type { Sprite } from './battle-vertical-sprites.types.mjs'

const MEADOW = '#26351b'
const PLANE = { width: 800, height: 600, margin: 66 }
const TILES_PER_ROW = 8
const TILE = 128
const TILE_BORDER = 8
const TILE_PICTURE = 112
const DRAWN_PICTURE = 110

function paintBackdrop(
  brush: CanvasRenderingContext2D,
  backdrop: HTMLCanvasElement,
  { width, height }: ShownSize,
): void {
  const ratio = Math.max(width / backdrop.width, height / backdrop.height)
  const shownWidth = backdrop.width * ratio
  const shownHeight = backdrop.height * ratio

  brush.drawImage(
    backdrop,
    (width - shownWidth) / 2,
    (height - shownHeight) / 2,
    shownWidth,
    shownHeight,
  )
}

function paintPlane(
  brush: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  { scale, left, top: upper }: VerticalProjection,
): void {
  const { width, height, margin } = PLANE

  brush.save()
  brush.transform(
    0,
    -scale,
    scale,
    0,
    left - margin * scale,
    upper + width * scale,
  )
  brush.drawImage(image, 0, 0, width, height)
  brush.restore()
}

function paintSprite(
  brush: CanvasRenderingContext2D,
  atlas: CanvasImageSource,
  { bounds, point, index }: Sprite,
  scale: number,
): Omit<UnitArea, 'unit'> {
  const { w: width, h: height } = bounds
  const size = (Math.max(width, height) * scale * TILE_PICTURE) / DRAWN_PICTURE
  const centerX = point.x + (bounds.x + width / 2 - bounds.renderX) * scale
  const centerY = point.y + (bounds.y + height / 2 - bounds.renderY) * scale
  const left = centerX - (width * scale) / 2
  const right = centerX + (width * scale) / 2
  const upper = centerY - (height * scale) / 2
  const bottom = centerY + (height * scale) / 2

  brush.drawImage(
    atlas,
    (index % TILES_PER_ROW) * TILE + TILE_BORDER,
    Math.floor(index / TILES_PER_ROW) * TILE + TILE_BORDER,
    TILE_PICTURE,
    TILE_PICTURE,
    centerX - size / 2,
    centerY - size / 2,
    size,
    size,
  )

  return { left, right, top: upper, bottom }
}

function paintSprites(
  brush: CanvasRenderingContext2D,
  atlas: CanvasImageSource,
  sprites: readonly Sprite[],
  activeStack: number | undefined,
  scale: number,
): UnitArea[] {
  const areas: UnitArea[] = []

  for (const sprite of sprites) {
    const { unit, point } = sprite
    const area = paintSprite(brush, atlas, sprite, scale)

    if (unit) {
      areas.push({ unit, ...area })

      if (unit.stackId === activeStack) {
        paintActiveStack(brush, point, scale)
      }
    }
  }

  return areas
}

export function paintFlatBattle(
  brush: CanvasRenderingContext2D,
  size: ShownSize,
  geometry: VerticalProjection,
  { state, selected, planes, atlas, sprites, grid }: FlatBattle,
): UnitArea[] {
  const { width, height } = size
  const { scale, project } = geometry
  const { atlas: siegeAtlas, pieces } = siegePictures()

  brush.fillStyle = MEADOW
  brush.fillRect(0, 0, width, height)

  if (planes.background) {
    paintBackdrop(brush, planes.background, size)
  }

  if (planes.ground) {
    paintPlane(brush, planes.ground, geometry)
  }

  paintVerticalFortifications(brush, state, project, scale, siegeAtlas, pieces)
  grid.paint(brush, width, height, state, project)
  paintSelection(brush, state, selected, project)

  const units = paintSprites(brush, atlas, sprites, state.activeStack, scale)

  if (planes.effects) {
    paintPlane(brush, planes.effects, geometry)
  }

  return units
}
