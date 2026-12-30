import type { SpriteCrop } from './town-building-crops.mjs'
import type { Rect } from './town-building-layout.mjs'

export function createPictures() {
  const images = new Map<string, HTMLImageElement>()
  const decoded = new WeakSet<HTMLImageElement>()
  const failed = new WeakSet<HTMLImageElement>()

  const isReady = (picture: HTMLImageElement) =>
    picture.complete && picture.naturalWidth > 0 && decoded.has(picture)

  function load(url: string) {
    const known = images.get(url)
    if (known) return known

    const picture = new Image()
    picture.addEventListener('error', () => failed.add(picture), {
      once: true,
    })
    picture.addEventListener(
      'load',
      () => {
        if (picture.decode)
          void picture.decode().then(
            () => decoded.add(picture),
            () => failed.add(picture),
          )
        else decoded.add(picture)
      },
      { once: true },
    )
    picture.src = url
    images.set(url, picture)

    return picture
  }

  return {
    load,
    find: (url: string | undefined) => (url ? load(url) : null),
    ready: (picture: HTMLImageElement | null) =>
      picture && isReady(picture) ? picture : null,
    settled: (picture: HTMLImageElement | null) =>
      !picture || isReady(picture) || failed.has(picture),
  }
}

export function drawTownBuilding(
  ctx: Pick<CanvasRenderingContext2D, 'drawImage'>,
  picture: HTMLImageElement,
  building: Rect & { readonly crop: SpriteCrop | undefined },
) {
  const { x: left, y: top, w: width, h: height, crop } = building
  if (!crop) {
    ctx.drawImage(picture, left, top, width, height)

    return
  }

  const [cropLeft, cropTop, cropWidth, cropHeight] = crop
  ctx.drawImage(
    picture,
    cropLeft * picture.naturalWidth,
    cropTop * picture.naturalHeight,
    cropWidth * picture.naturalWidth,
    cropHeight * picture.naturalHeight,
    left,
    top,
    width,
    height,
  )
}

export function drawBackground(
  ctx: Pick<CanvasRenderingContext2D, 'drawImage'>,
  picture: HTMLImageElement,
  width: number,
  height: number,
) {
  const { naturalWidth, naturalHeight } = picture
  const scale = Math.max(width / naturalWidth, height / naturalHeight)
  const shownWidth = width / scale
  const shownHeight = height / scale
  ctx.drawImage(
    picture,
    (naturalWidth - shownWidth) / 2,
    (naturalHeight - shownHeight) / 2,
    shownWidth,
    shownHeight,
    0,
    0,
    width,
    height,
  )
}
