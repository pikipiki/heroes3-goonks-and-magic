import { createGroundChunks } from './ground-chunks.mjs'
import { CHUNKS_AT_ONCE } from './map-space.mjs'
import { readMapPacket } from './map-packet.mjs'
import { arrangeThings } from './map-things.mjs'
import { createSpriteAtlas } from './sprite-atlas.mjs'
import { createTilePicture } from './tile-picture.mjs'
import type { ScreenPoint } from '../contracts/relief.types.mjs'
import type { MapPacket, MapThings } from './map-world.types.mjs'
import type { MapPictures } from './map-passes.types.mjs'
import type { MapWorld, ShownWorld } from './map-world-state.types.mjs'

const NOTHING: MapThings = { flat: [], standing: [] }
const ORIGIN: ScreenPoint = { x: 0, y: 0 }

export function createMapWorld(context: WebGL2RenderingContext): MapWorld {
  const atlas = createSpriteAtlas(context)
  const ground = createGroundChunks(context)
  const tilePicture = createTilePicture(context)
  let generation = 0
  let isComplete = false
  let shown: ShownWorld = {
    view: 'loading',
    level: 0,
    centre: ORIGIN,
    corner: ORIGIN,
    things: NOTHING,
  }

  const pictures: MapPictures = {
    ground: ground.texture,
    tiles: tilePicture.texture,
    bindSprites: atlas.bind,
  }

  function restart(next: number): void {
    generation = next
    isComplete = false
    atlas.forget()
    ground.forget()
  }

  function show(packet: MapPacket): void {
    const { level, centre, corner, chunks, sprites, tiles } = packet

    function hasGround(column: number, line: number): boolean {
      return ground.hasChunk(level, column, line)
    }

    atlas.addSprites(sprites)
    ground.addChunks(level, chunks)
    tilePicture.send({ tiles, corner, hasGround })
    isComplete ||= chunks.length < CHUNKS_AT_ONCE

    const things = arrangeThings(packet.things, atlas.spriteOf)
    const view = isComplete ? 'relief' : 'loading'

    shown = { view, level, centre, corner, things }
  }

  function receive(buffer: ArrayBuffer): void {
    const packet = readMapPacket(buffer)

    if (!packet) {
      shown = { ...shown, view: 'flat' }

      return
    }

    if (packet.generation !== generation) {
      restart(packet.generation)
    }

    if (packet.isAdventure) {
      show(packet)
    } else {
      shown = { ...shown, view: 'flat' }
    }
  }

  function read(): ShownWorld {
    return shown
  }

  return { pictures, receive, read }
}
