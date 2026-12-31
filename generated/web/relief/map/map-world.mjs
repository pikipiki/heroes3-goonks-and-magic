import { createGroundChunks } from './ground-chunks.mjs'
import { CHUNKS_AT_ONCE } from './map-space.mjs'
import { readMapPacket } from './map-packet.mjs'
import { arrangeThings } from './map-things.mjs'
import { createSpriteAtlas } from './sprite-atlas.mjs'
import { createTilePicture } from './tile-picture.mjs'
const NOTHING = { flat: [], standing: [] }
const ORIGIN = { x: 0, y: 0 }
export function createMapWorld(context) {
  const atlas = createSpriteAtlas(context)
  const ground = createGroundChunks(context)
  const tilePicture = createTilePicture(context)
  let generation = 0
  let isComplete = false
  let shown = {
    view: 'loading',
    level: 0,
    centre: ORIGIN,
    corner: ORIGIN,
    things: NOTHING,
  }
  const pictures = {
    ground: ground.texture,
    tiles: tilePicture.texture,
    bindSprites: atlas.bind,
  }
  function restart(next) {
    generation = next
    isComplete = false
    atlas.forget()
    ground.forget()
  }
  function show(packet) {
    const { level, centre, corner, chunks, sprites, tiles } = packet
    function hasGround(column, line) {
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
  function receive(buffer) {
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
  function read() {
    return shown
  }
  return { pictures, receive, read }
}
