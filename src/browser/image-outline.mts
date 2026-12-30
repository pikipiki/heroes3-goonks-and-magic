export type OutlinedPicture = HTMLImageElement | HTMLCanvasElement
export type PictureCrop = readonly [
  left: number,
  top: number,
  width: number,
  height: number,
]

const outlineOffsets: readonly (readonly [number, number])[] = [
  [-3, 0],
  [3, 0],
  [0, -3],
  [0, 3],
  [-2, -2],
  [2, -2],
  [-2, 2],
  [2, 2],
]
const masks = new WeakMap<OutlinedPicture, HTMLCanvasElement>()

function pictureSize(picture: OutlinedPicture): [number, number] {
  const natural = 'naturalWidth' in picture ? picture : null

  return [
    natural?.naturalWidth || picture.width,
    natural?.naturalHeight || picture.height,
  ]
}

function tintedMask(
  picture: OutlinedPicture,
  color: string,
): HTMLCanvasElement {
  const known = masks.get(picture)
  if (known) return known

  const mask = document.createElement('canvas')
  const [width, height] = pictureSize(picture)
  mask.width = width
  mask.height = height
  const context = mask.getContext('2d')
  if (!context) throw new TypeError('The outline mask has no 2D context.')

  context.drawImage(picture, 0, 0)
  context.globalCompositeOperation = 'source-in'
  context.fillStyle = color
  context.fillRect(0, 0, mask.width, mask.height)
  masks.set(picture, mask)

  return mask
}

export function paintBuildingOutline(
  ctx: Pick<CanvasRenderingContext2D, 'drawImage'>,
  picture: OutlinedPicture,
  left: number,
  top: number,
  width: number,
  height: number,
  color = '#ff453d',
  crop: PictureCrop | null = null,
): void {
  const mask = tintedMask(picture, color)

  const draw = (image: OutlinedPicture, offsetX = 0, offsetY = 0) => {
    const [sceneX, sceneY] = [left + offsetX, top + offsetY]
    if (!crop) {
      ctx.drawImage(image, sceneX, sceneY, width, height)

      return
    }

    const [cropX, cropY, cropWidth, cropHeight] = crop
    const [imageWidth, imageHeight] = pictureSize(image)
    ctx.drawImage(
      image,
      cropX * imageWidth,
      cropY * imageHeight,
      cropWidth * imageWidth,
      cropHeight * imageHeight,
      sceneX,
      sceneY,
      width,
      height,
    )
  }

  for (const [offsetX, offsetY] of outlineOffsets) draw(mask, offsetX, offsetY)

  draw(picture)
}
