import {
  creaturePreviews,
  visitedObjectPicture,
} from './engine/engine-pictures.mjs'
import { required } from './required-value.mjs'
const iconSize = 96
const visibleAlpha = 32
const objectMargin = 16
const settleTime = 80
const contextOf = (canvas) => required(canvas.getContext('2d'), 'dialog canvas')
function drawFitted(
  canvas,
  picture,
  { x: left, y: top, w: width, h: height },
  margin = 0,
) {
  const scale = Math.min(
    (canvas.width - margin) / width,
    (canvas.height - margin) / height,
  )
  contextOf(canvas).drawImage(
    picture,
    left,
    top,
    width,
    height,
    (canvas.width - width * scale) / 2,
    (canvas.height - height * scale) / 2,
    width * scale,
    height * scale,
  )
}
const clear = (canvas) =>
  contextOf(canvas).clearRect(0, 0, canvas.width, canvas.height)
function visibleArea(picture) {
  const { width, height } = picture
  const { data } = contextOf(picture).getImageData(0, 0, width, height)
  let left = width
  let top = height
  let right = 0
  let bottom = 0
  for (const [index, alpha] of data.entries()) {
    if (index % 4 !== 3 || alpha <= visibleAlpha) continue
    const pixel = (index - 3) / 4
    const column = pixel % width
    const row = Math.floor(pixel / width)
    left = Math.min(left, column)
    top = Math.min(top, row)
    right = Math.max(right, column)
    bottom = Math.max(bottom, row)
  }
  return right >= left
    ? { x: left, y: top, w: right - left + 1, h: bottom - top + 1 }
    : { x: 0, y: 0, w: width, h: height }
}
function createObjectPainter(panel) {
  let measured
  let area = { x: 0, y: 0, w: 0, h: 0 }
  return () => {
    const canvas = panel.querySelector('.visited-object-art')
    const picture = visitedObjectPicture()
    if (!canvas || !picture) return
    clear(canvas)
    if (measured !== picture) {
      measured = picture
      area = visibleArea(picture)
    }
    drawFitted(canvas, picture, area, objectMargin)
  }
}
function paintCreature(panel, previewKey) {
  const canvas = panel.querySelector('.commander-preview')
  const { atlas, rects } = creaturePreviews()
  const rect = previewKey === undefined ? undefined : rects?.get(previewKey)
  if (!canvas || !rect || !atlas) return
  clear(canvas)
  drawFitted(canvas, atlas, rect)
}
export function createDialogPainter(panel) {
  const snapshot = document.createElement('canvas')
  snapshot.width = 800
  snapshot.height = 600
  const paintObject = createObjectPainter(panel)
  let waiting = false
  let captured = false
  let captureAfter = 0
  let shownGeometry = ''
  function draw() {
    for (const { canvas, rect } of painter.icons) {
      if (!rect || rect.w <= 0 || rect.h <= 0) continue
      contextOf(canvas).clearRect(0, 0, iconSize, iconSize)
      drawFitted(canvas, snapshot, rect)
    }
  }
  const painter = {
    icons: [],
    expect(geometry) {
      waiting = true
      captureAfter = performance.now() + settleTime
      panel.setAttribute('aria-busy', 'true')
      captured &&= geometry === shownGeometry
      shownGeometry = geometry
      if (captured) draw()
    },
    redraw() {
      if (captured) draw()
    },
    forget() {
      painter.icons = []
      captured = false
    },
    paint(source, previewKey) {
      paintCreature(panel, previewKey)
      paintObject()
      if (!waiting || performance.now() < captureAfter) return
      contextOf(snapshot).drawImage(source, 0, 0, 800, 600)
      draw()
      captured = true
      waiting = false
      panel.setAttribute('aria-busy', 'false')
    },
  }
  return painter
}
