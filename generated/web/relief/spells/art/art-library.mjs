import { createArtSheet } from './art-sheet.mjs'
import { readStrip } from './art-strip.mjs'
const SHEET_LIMIT = 6
const PACKED_MARK = 0x78
async function unpack(bytes) {
  if (bytes[0] !== PACKED_MARK) {
    return bytes
  }
  const unpacking = new DecompressionStream('deflate')
  const stream = new Blob([bytes]).stream().pipeThrough(unpacking)
  const buffer = await new Response(stream).arrayBuffer()
  return new Uint8Array(buffer)
}
async function loadStrip(archive, name) {
  const packed = archive.find(name)
  return packed && readStrip(await unpack(new Uint8Array(packed)))
}
export function createArtLibrary(context, archive) {
  const strips = new Map()
  const sheets = new Map()
  async function request(name) {
    strips.set(name, undefined)
    try {
      strips.set(name, await loadStrip(archive, name))
    } catch {
      strips.set(name, undefined)
    }
  }
  function dropOldest() {
    const [oldest] = sheets
    if (oldest && sheets.size >= SHEET_LIMIT) {
      const [name, { texture }] = oldest
      context.deleteTexture(texture)
      sheets.delete(name)
      strips.delete(name)
    }
  }
  return (name) => {
    const sheet = sheets.get(name)
    if (sheet) {
      return sheet
    }
    const strip = strips.get(name)
    if (!strip) {
      if (!strips.has(name)) {
        void request(name)
      }
      return undefined
    }
    dropOldest()
    const created = createArtSheet(context, strip)
    sheets.set(name, created)
    return created
  }
}
