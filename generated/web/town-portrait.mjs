import { getLanguage } from './i18n.mjs'
import { paintBuildingOutline } from './image-outline.mjs'
import { required } from './required-value.mjs'
import { battleRelief } from './shown-battle-relief.mjs'
import { createLayout } from './town-portrait-labels.mjs'
import { localKey } from './town-portrait-layout.mjs'
import { createTownOverlay } from './town-portrait-overlay.mjs'
import {
  createPictures,
  drawBackground,
  drawTownBuilding,
} from './town-portrait-pictures.mjs'
import { openReliefsBeforePlay } from './relief-early.mjs'
import { createTownRelief } from './town-relief.mjs'
import { townBuildingArt } from './town/building-art.mjs'
import { eighthTownArt } from './town/eighth/building-art.mjs'
export { eighthTownRecruitment } from './town-portrait-labels.mjs'
export {
  factionPortraitBuildings,
  townPortraitBuildings,
} from './town-portrait-layout.mjs'
export { TOWN_SITES } from './town-portrait-sites.mjs'
const isEighthDwelling = /^dwelling(?:Up)?Lvl8$/
export function isGoonkTown(state) {
  return (
    state.townFaction === 'goonk:goonk' ||
    (state.buildings || []).some(({ key }) => String(key).startsWith('goonk:'))
  )
}
export function portraitTownFaction(state) {
  if (isGoonkTown(state)) return 'goonk'
  const key = localKey({ key: state.townFaction })
  return townBuildingArt[key] ? key : null
}
export const supportsTownPortrait = (state) => !!portraitTownFaction(state)
const townFile = (path) => {
  const address = `./town/${path}`
  return new URL(address, import.meta.url).href
}
function buildingSprite(faction, key) {
  const eighth = isEighthDwelling.test(key) ? eighthTownArt[faction] : undefined
  return townFile(
    eighth ? `eighth/${eighth.file}` : `${faction}/structures/${key}.webp`,
  )
}
export function townBuildingCardImage(state, building, asset) {
  const key = localKey(building)
  const faction = portraitTownFaction(state)
  if (faction === 'goonk')
    return asset(`goonk/card-${key}.png`) || asset(`goonk/structure-${key}.png`)
  const town = String(faction)
  return townBuildingArt[town]?.[key] || isEighthDwelling.test(key)
    ? buildingSprite(town, key)
    : ''
}
export function eighthTownViewport(width, height) {
  return { x: 0, y: 0, width, height, badgeWidth: 0 }
}
function createArtwork(asset, pictures) {
  const layoutFor = createLayout()
  return (state, width, height, faction) => {
    const goonk = faction === 'goonk'
    const background = pictures.load(
      townFile(goonk ? 'portrait-v2.webp' : `${faction}/portrait-v1.webp`),
    )
    const buildings = layoutFor(state, width, height, faction)
    const artwork = buildings.map((building) => {
      const { artKey } = building
      return {
        building,
        picture: pictures.find(
          goonk
            ? asset(`goonk/structure-${artKey}.png`)
            : buildingSprite(faction, artKey),
        ),
        outline: goonk
          ? pictures.find(asset(`goonk/outline-${artKey}.png`))
          : null,
      }
    })
    return { background, buildings, artwork }
  }
}
function drawHovered(ctx, picture, building, outline) {
  if (outline) {
    drawTownBuilding(ctx, outline, building)
    return
  }
  ctx.save()
  ctx.shadowColor = '#ffe78a'
  ctx.shadowBlur = 8
  drawTownBuilding(ctx, picture, building)
  ctx.restore()
}
const paintNewOutline = (
  ctx,
  picture,
  { x: left, y: top, w: width, h: height, crop },
) =>
  paintBuildingOutline(ctx, picture, left, top, width, height, undefined, crop)
const overlayKey = (buildings, faction, width, height) =>
  JSON.stringify([
    faction,
    width,
    height,
    getLanguage(),
    buildings.map(({ id: buildingId, name, hit: area, labelTop }) => [
      buildingId,
      name,
      area,
      labelTop,
    ]),
  ])
function createMeasure() {
  const canvas = document.createElement('canvas')
  const brush = required(canvas.getContext('2d'), 'town name canvas')
  brush.font = '10px Georgia'
  return (label) => brush.measureText(label).width
}
function createFlatPainter(pictures, overlay) {
  function drawArtwork(context, { building, picture, outline }, newBuilding) {
    const image = pictures.ready(picture)
    if (!image) return
    drawTownBuilding(context, image, building)
    if (newBuilding === building.id) paintNewOutline(context, image, building)
    if (overlay.hovered === building.id)
      drawHovered(context, image, building, pictures.ready(outline))
  }
  return (context, shown, { width, height }, newBuilding) => {
    const background = pictures.ready(shown.background)
    if (background) drawBackground(context, background, width, height)
    for (const artwork of shown.artwork) {
      drawArtwork(context, artwork, newBuilding)
    }
  }
}
function shownSize(scene, root) {
  const width = scene.clientWidth || root.clientWidth
  const height = scene.clientHeight || root.clientHeight
  return { width, height }
}
function isTownReady(opening, { settled }, { background, artwork }) {
  if (opening !== 'flat') {
    return opening === 'ready'
  }
  return settled(background) && artwork.every(({ picture }) => settled(picture))
}
function followMode({ mode }, { warm, close }, enabled) {
  if (mode === 'map') {
    battleRelief.openEarly()
  }
  if (mode === 'map' && enabled) {
    warm()
  }
  if (mode === 'battle') {
    close()
  }
}
export function createTownPortrait(options) {
  const { root, scene } = options
  const overlay = createTownOverlay(options)
  const pictures = createPictures()
  const artworkFor = createArtwork(options.asset, pictures)
  const drawFlat = createFlatPainter(pictures, overlay)
  const measure = createMeasure()
  const relief = createTownRelief({ root, measure })
  openReliefsBeforePlay(relief.warm)
  let activeFaction
  let wasRelief = false
  let newBuilding = null
  pictures.load(townFile('portrait-v2.webp'))
  pictures.load(townFile('castle/portrait-v1.webp'))
  function assets(state, { width, height }, faction) {
    if (activeFaction !== faction) {
      activeFaction = faction
      overlay.clear()
    }
    return artworkFor(state, width, height, faction)
  }
  return {
    prepare(state, enabled = true) {
      const faction = portraitTownFaction(state)
      followMode(state, relief, enabled)
      if (!enabled || state.mode !== 'town' || !faction) return true
      const { width, height } = shownSize(scene, root)
      const shown = assets(state, { width, height }, faction)
      const view = { ...shown, faction, width, height, day: state.day }
      const opening = relief.prepare({ ...view, hovered: undefined })
      return isTownReady(opening, pictures, shown)
    },
    highlight(buildingId) {
      newBuilding = buildingId
    },
    paint(ctx, width, height, state, enabled) {
      const faction = portraitTownFaction(state)
      if (!enabled || state.mode !== 'town' || !faction) {
        overlay.release()
        relief.release()
        delete root.dataset.townLayout
        return false
      }
      const shown = assets(state, { width, height }, faction)
      const hovered = overlay.hovered ?? newBuilding ?? undefined
      const { buildings } = shown
      const { day: gameDay } = state
      const view = { faction, width, height, buildings, day: gameDay, hovered }
      const placed = relief.follow(view)
      if (!placed && !pictures.settled(shown.background)) {
        overlay.release()
        return true
      }
      overlay.show(faction, width, height)
      const isRelief = placed !== undefined
      if (isRelief !== wasRelief) {
        wasRelief = isRelief
        overlay.clear()
      }
      if (!isRelief) {
        drawFlat(ctx, shown, { width, height }, newBuilding)
      }
      const targets = placed ?? buildings
      const key = overlayKey(targets, faction, width, height)
      overlay.sync(key, targets, faction)
      return true
    },
  }
}
