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
import type { TownBuilding, TownState } from './town-portrait-layout.mjs'
import type { TownBuildingTarget } from './town-portrait-overlay.mjs'
import type {
  ShownSize,
  TownIdentity,
  TownPortraitPaintContext,
} from './town-portrait.types.mts'
import type { TownOpening, TownReliefLife } from './town-relief.types.mjs'

export { eighthTownRecruitment } from './town-portrait-labels.mjs'
export {
  factionPortraitBuildings,
  townPortraitBuildings,
} from './town-portrait-layout.mjs'
export { TOWN_SITES } from './town-portrait-sites.mjs'

export type TownAsset = (path: string) => string | undefined

interface TownPortraitOptions {
  readonly root: HTMLElement
  readonly scene: Element
  readonly asset: TownAsset
  readonly command: (action: number, value: number) => void
  readonly getState: () => TownState
}

const isEighthDwelling = /^dwelling(?:Up)?Lvl8$/

export function isGoonkTown(state: TownIdentity) {
  return (
    state.townFaction === 'goonk:goonk' ||
    (state.buildings || []).some(({ key }) => String(key).startsWith('goonk:'))
  )
}

export function portraitTownFaction(state: TownState) {
  if (isGoonkTown(state)) return 'goonk'

  const key = localKey({ key: state.townFaction })

  return townBuildingArt[key] ? key : null
}

export const supportsTownPortrait = (state: TownState) =>
  !!portraitTownFaction(state)

const townFile = (path: string) => {
  const address = `./town/${path}`

  return new URL(address, import.meta.url).href
}

function buildingSprite(faction: string, key: string) {
  const eighth = isEighthDwelling.test(key) ? eighthTownArt[faction] : undefined

  return townFile(
    eighth ? `eighth/${eighth.file}` : `${faction}/structures/${key}.webp`,
  )
}

export function townBuildingCardImage(
  state: TownState,
  building: Pick<TownBuilding, 'key'>,
  asset: TownAsset,
) {
  const key = localKey(building)
  const faction = portraitTownFaction(state)
  if (faction === 'goonk')
    return asset(`goonk/card-${key}.png`) || asset(`goonk/structure-${key}.png`)

  const town = String(faction)

  return townBuildingArt[town]?.[key] || isEighthDwelling.test(key)
    ? buildingSprite(town, key)
    : ''
}

export function eighthTownViewport(width: number, height: number) {
  return { x: 0, y: 0, width, height, badgeWidth: 0 }
}

interface Artwork {
  readonly building: ReturnType<ReturnType<typeof createLayout>>[number]
  readonly picture: HTMLImageElement | null
  readonly outline: HTMLImageElement | null
}

function createArtwork(
  asset: TownAsset,
  pictures: ReturnType<typeof createPictures>,
) {
  const layoutFor = createLayout()

  return (state: TownState, width: number, height: number, faction: string) => {
    const goonk = faction === 'goonk'
    const background = pictures.load(
      townFile(goonk ? 'portrait-v2.webp' : `${faction}/portrait-v1.webp`),
    )
    const buildings = layoutFor(state, width, height, faction)
    const artwork = buildings.map((building): Artwork => {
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

function drawHovered(
  ctx: TownPortraitPaintContext,
  picture: HTMLImageElement,
  building: Artwork['building'],
  outline: HTMLImageElement | null,
) {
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
  ctx: TownPortraitPaintContext,
  picture: HTMLImageElement,
  { x: left, y: top, w: width, h: height, crop }: Artwork['building'],
) =>
  paintBuildingOutline(ctx, picture, left, top, width, height, undefined, crop)

const overlayKey = (
  buildings: readonly TownBuildingTarget[],
  faction: string,
  width: number,
  height: number,
) =>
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

function createMeasure(): (label: string) => number {
  const canvas = document.createElement('canvas')
  const brush = required(canvas.getContext('2d'), 'town name canvas')

  brush.font = '10px Georgia'

  return (label) => brush.measureText(label).width
}

function createFlatPainter(
  pictures: ReturnType<typeof createPictures>,
  overlay: ReturnType<typeof createTownOverlay>,
) {
  function drawArtwork(
    context: TownPortraitPaintContext,
    { building, picture, outline }: Artwork,
    newBuilding: number | null | undefined,
  ) {
    const image = pictures.ready(picture)
    if (!image) return

    drawTownBuilding(context, image, building)
    if (newBuilding === building.id) paintNewOutline(context, image, building)

    if (overlay.hovered === building.id)
      drawHovered(context, image, building, pictures.ready(outline))
  }

  return (
    context: TownPortraitPaintContext,
    shown: ReturnType<ReturnType<typeof createArtwork>>,
    { width, height }: ShownSize,
    newBuilding: number | null | undefined,
  ) => {
    const background = pictures.ready(shown.background)
    if (background) drawBackground(context, background, width, height)

    for (const artwork of shown.artwork) {
      drawArtwork(context, artwork, newBuilding)
    }
  }
}

function shownSize(scene: Element, root: HTMLElement): ShownSize {
  const width = scene.clientWidth || root.clientWidth
  const height = scene.clientHeight || root.clientHeight

  return { width, height }
}

function isTownReady(
  opening: TownOpening,
  { settled }: ReturnType<typeof createPictures>,
  { background, artwork }: ReturnType<ReturnType<typeof createArtwork>>,
): boolean {
  if (opening !== 'flat') {
    return opening === 'ready'
  }

  return settled(background) && artwork.every(({ picture }) => settled(picture))
}

function followMode(
  { mode }: TownState,
  { warm, close }: TownReliefLife,
  enabled: boolean,
): void {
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

export function createTownPortrait(options: TownPortraitOptions) {
  const { root, scene } = options
  const overlay = createTownOverlay(options)
  const pictures = createPictures()
  const artworkFor = createArtwork(options.asset, pictures)
  const drawFlat = createFlatPainter(pictures, overlay)
  const measure = createMeasure()
  const relief = createTownRelief<Artwork['building']>({ root, measure })

  openReliefsBeforePlay(relief.warm)
  let activeFaction: string | undefined
  let wasRelief = false
  let newBuilding: number | null | undefined = null
  pictures.load(townFile('portrait-v2.webp'))
  pictures.load(townFile('castle/portrait-v1.webp'))

  function assets(
    state: TownState,
    { width, height }: ShownSize,
    faction: string,
  ) {
    if (activeFaction !== faction) {
      activeFaction = faction
      overlay.clear()
    }

    return artworkFor(state, width, height, faction)
  }

  return {
    prepare(state: TownState, enabled = true) {
      const faction = portraitTownFaction(state)
      followMode(state, relief, enabled)

      if (!enabled || state.mode !== 'town' || !faction) return true

      const { width, height } = shownSize(scene, root)
      const shown = assets(state, { width, height }, faction)
      const view = { ...shown, faction, width, height, day: state.day }
      const opening = relief.prepare({ ...view, hovered: undefined })

      return isTownReady(opening, pictures, shown)
    },
    highlight(buildingId?: number | null) {
      newBuilding = buildingId
    },
    paint(
      ctx: TownPortraitPaintContext,
      width: number,
      height: number,
      state: TownState,
      enabled: unknown,
    ) {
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
