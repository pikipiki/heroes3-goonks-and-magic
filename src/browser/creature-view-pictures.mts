import type { PreviewCanvas } from './creature-view-paint.mjs'
import { required } from './required-value.mjs'

export function keepPictures(canvases: readonly PreviewCanvas[]) {
  const pictures = new Map<string | undefined, HTMLCanvasElement>()
  for (const canvas of canvases) {
    if (!canvas.width || !canvas.height) continue

    const image = document.createElement('canvas')
    image.width = canvas.width
    image.height = canvas.height
    required(image.getContext('2d'), 'kept picture').drawImage(canvas, 0, 0)
    pictures.set(canvas.dataset['previewCreature'], image)
  }

  return pictures
}

export function restorePictures(
  canvases: readonly PreviewCanvas[],
  pictures: ReadonlyMap<string | undefined, HTMLCanvasElement>,
) {
  for (const canvas of canvases) {
    const image = pictures.get(canvas.dataset['previewCreature'])
    if (!image) continue

    canvas.width = image.width
    canvas.height = image.height
    required(canvas.getContext('2d'), 'preview').drawImage(image, 0, 0)
  }
}
