import { hdCreaturePortrait, paintHDCreature } from './goonk-hd-portraits.mjs'
import { required } from './required-value.mjs'
const portraitSize = 96
const portraitColumns = 8
const isCurrentIcon = ({ _hallPaint: painted }) =>
  painted?.[1] === window.goonkPortraitVersion &&
  painted?.[2] === window.goonkPortraitAtlas
const isOutside = (box, clip) =>
  box.bottom < 0 ||
  box.top > innerHeight ||
  (!!clip &&
    (box.bottom <= clip.top ||
      box.top >= clip.bottom ||
      box.right <= clip.left ||
      box.right >= clip.right))
function atlasRectOf(unit, unitId) {
  if (!unit?.previewAtlas) return null
  return window.goonkCreaturePreviewRects?.get(unit.previewKey ?? unitId)
}
function resize(canvas, { width, height }) {
  if (canvas.width === width && canvas.height === height) return
  canvas.width = width
  canvas.height = height
  canvas._hallPaint = null
  canvas._previewVersion = null
}
function drawLive(context, source, { atlasRect }, rect, { width, height }) {
  const zoom = Math.min(width / rect.w, height / rect.h)
  const shownWidth = rect.w * zoom
  const shownHeight = rect.h * zoom
  const horizontal = source.width / 800
  const vertical = source.height / 600
  const crop = atlasRect ?? {
    x: rect.x * horizontal,
    y: rect.y * vertical,
    w: rect.w * horizontal,
    h: rect.h * vertical,
  }
  context.drawImage(
    atlasRect
      ? required(window.goonkCreaturePreviewAtlas, 'creature preview atlas')
      : source,
    crop.x,
    crop.y,
    crop.w,
    crop.h,
    (width - shownWidth) / 2,
    (height - shownHeight) / 2,
    shownWidth,
    shownHeight,
  )
}
function drawPortrait(context, unitId, { width, height }) {
  const index = window.goonkPortraitIds?.get(unitId)
  const atlas = window.goonkPortraitAtlas
  if (index === undefined || !atlas) return
  const size = Math.min(width, height)
  context.drawImage(
    atlas,
    (index % portraitColumns) * portraitSize,
    Math.floor(index / portraitColumns) * portraitSize,
    portraitSize,
    portraitSize,
    (width - size) / 2,
    (height - size) / 2,
    size,
    size,
  )
}
function draw(canvas, source, picture, size) {
  const { rect, portrait, isIcon, unitId } = picture
  const { width, height } = size
  const context = required(canvas.getContext('2d'), 'canvas context')
  context.clearRect(0, 0, width, height)
  if (!isIcon) {
    context.fillStyle = '#17130c'
    context.fillRect(0, 0, width, height)
  }
  if (rect) drawLive(context, source, picture, rect, size)
  else if (portrait) paintHDCreature(context, portrait, width, height)
  else drawPortrait(context, unitId, size)
}
function describePicture(
  canvas,
  { state, variants, iconsDirty, reducedMotion },
) {
  const { previewCreature, hallPreview, hallIcon, hallActive } = canvas.dataset
  const unitId = Number(previewCreature ?? hallPreview ?? hallIcon)
  const unit = state.previewUnits?.findLast((shown) => shown.id === unitId)
  const isIcon = hallIcon !== undefined
  const isStill = isIcon && !(hallActive === 'true' && !reducedMotion)
  if (isStill && !iconsDirty && isCurrentIcon(canvas)) return null
  const live = isStill ? null : unit?.preview
  return {
    unit,
    unitId,
    isIcon,
    rect: live?.w ? live : null,
    staticUnit: variants.find((choice) => choice.id === unitId) || unit,
  }
}
export function paintPreview(canvas, frame) {
  const described = describePicture(canvas, frame)
  if (!described) return true
  const { unit, unitId, isIcon, rect, staticUnit } = described
  const box = canvas.getBoundingClientRect()
  if (isOutside(box, frame.clip)) return true
  const portrait = rect ? null : hdCreaturePortrait(staticUnit)
  const atlasRect = (rect && atlasRectOf(unit, unitId)) || null
  if (rect && unit?.previewAtlas && !atlasRect) return true
  const scale = Math.min(devicePixelRatio || 1, portrait ? 3 : 2)
  const width = Math.round(box.width * scale)
  const height = Math.round(box.height * scale)
  if (width < 1 || height < 1) return true
  resize(canvas, { width, height })
  const { goonkPortraitVersion, goonkPortraitAtlas } = window
  const paintKey = [
    portrait?.image,
    goonkPortraitVersion,
    goonkPortraitAtlas,
    unitId,
    width,
    height,
  ]
  const isStaticIcon = isIcon && !rect
  if (
    isStaticIcon &&
    canvas._hallPaint?.every((value, index) => value === paintKey[index])
  )
    return true
  const isPainted = isStaticIcon && !!(portrait || goonkPortraitAtlas)
  canvas._hallPaint = isPainted ? paintKey : null
  const version = window.goonkCreaturePreviewVersion
  if (atlasRect && canvas._previewVersion === version) return true
  canvas._previewVersion = atlasRect ? version : null
  const picture = { unitId, isIcon, rect, portrait, atlasRect }
  draw(canvas, frame.source, picture, { width, height })
  return isPainted || !isStaticIcon
}
