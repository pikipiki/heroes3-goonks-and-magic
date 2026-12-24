import crypto from 'node:crypto'
import filesystem from 'node:fs'
import path from 'node:path'
import { CHUNK_SIZE, describeFile } from './assets.mjs'
const hashOf = (bytes) =>
  crypto.createHash('sha256').update(bytes).digest('hex')
const chunkPath = (directory, hash) => `${directory}/chunks/${hash}.bin`
const isRecord = (value) => typeof value === 'object' && value !== null
const isGamePath = (value) =>
  typeof value === 'string' &&
  /^(Data|Maps|Mp3)\//.test(value) &&
  value.split('/').every((part) => part && part !== '.' && part !== '..')
const isSize = (value) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const isChunkAt = (value, offset) =>
  isRecord(value) &&
  typeof value['hash'] === 'string' &&
  /^[a-f0-9]{64}$/.test(value['hash']) &&
  value['offset'] === offset &&
  isSize(value['size']) &&
  value['size'] > 0 &&
  value['size'] <= CHUNK_SIZE
function isCompleteFile(value) {
  if (!isRecord(value) || !isGamePath(value['path']) || !isSize(value['size']))
    throw Error('Chemin ou taille incorrect dans les données intégrées')
  const { size, chunks } = value
  let offset = 0
  if (!Array.isArray(chunks)) throw Error('Morceau incorrect')
  for (const chunk of chunks) {
    if (!isChunkAt(chunk, offset)) throw Error('Morceau incorrect')
    offset += chunk.size
  }
  if (offset !== size) throw Error('Données intégrées incomplètes')
  return true
}
const isManifest = (value) =>
  isRecord(value) &&
  Array.isArray(value['files']) &&
  value['files'].every(isCompleteFile)
function packFile({ source, destination, chunkSize, files, used }, name) {
  const full = path.join(source, name)
  const { size } = filesystem.statSync(full)
  const descriptor = filesystem.openSync(full, 'r')
  const digest = crypto.createHash('sha256')
  const chunks = []
  try {
    for (let offset = 0; offset < size; offset += chunkSize) {
      const bytes = Buffer.alloc(Math.min(chunkSize, size - offset))
      filesystem.readSync(descriptor, bytes, 0, bytes.length, offset)
      digest.update(bytes)
      const hash = hashOf(bytes)
      used.add(hash)
      filesystem.writeFileSync(chunkPath(destination, hash), bytes)
      chunks.push({ offset, size: bytes.length, hash })
    }
  } finally {
    filesystem.closeSync(descriptor)
  }
  files.push({ path: name, size, hash: digest.digest('hex'), chunks })
}
function packFolder(packing, relative) {
  const folder = path.join(packing.source, relative)
  if (!filesystem.existsSync(folder)) return
  const entries = filesystem
    .readdirSync(folder, { withFileTypes: true })
    .sort((first, second) => first.name.localeCompare(second.name))
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const name = `${relative}/${entry.name}`
    if (entry.isDirectory()) packFolder(packing, name)
    else if (entry.isFile() && name !== 'Maps/000-Goonk.vmap')
      packFile(packing, name)
  }
}
export function packBaseGame(
  source,
  destination,
  { chunkSize = CHUNK_SIZE } = {},
) {
  const folder = `${destination}/chunks`
  filesystem.mkdirSync(folder, { recursive: true })
  const files = []
  const used = new Set()
  const packing = { source, destination, chunkSize, files, used }
  for (const directory of ['Data', 'Maps', 'Mp3'])
    packFolder(packing, directory)
  const packed = new Set(files.map((file) => file.path.toLowerCase()))
  if (!packed.has('data/h3bitmap.lod') || !packed.has('data/h3sprite.lod'))
    throw Error('Données Heroes III manquantes')
  for (const file of filesystem.readdirSync(folder))
    if (file.endsWith('.bin') && !used.has(file.slice(0, -'.bin'.length)))
      filesystem.unlinkSync(`${folder}/${file}`)
  const manifest = { version: 1, chunkSize, files }
  filesystem.writeFileSync(
    `${destination}/manifest.json`,
    JSON.stringify(manifest, null, 2) + '\n',
  )
  return manifest
}
export function readBaseGame(directory) {
  const manifest = JSON.parse(
    filesystem.readFileSync(`${directory}/manifest.json`, 'utf8'),
  )
  if (!isManifest(manifest))
    throw TypeError('Liste des données intégrées illisible')
  return manifest
}
function visitFile(directory, file, consume) {
  const digest = crypto.createHash('sha256')
  for (const chunk of file.chunks) {
    const bytes = filesystem.readFileSync(chunkPath(directory, chunk.hash))
    if (bytes.length !== chunk.size || hashOf(bytes) !== chunk.hash)
      throw Error('Morceau altéré : ' + file.path)
    digest.update(bytes)
    consume(file, chunk, bytes)
  }
  if (digest.digest('hex') !== file.hash)
    throw Error('Fichier altéré : ' + file.path)
}
export function visitBaseGame(directory, consume) {
  const manifest = readBaseGame(directory)
  for (const file of manifest.files) visitFile(directory, file, consume)
  return manifest
}
export function unpackBaseGame(directory, destination) {
  for (const file of readBaseGame(directory).files) {
    const target = path.join(destination, file.path)
    if (
      filesystem.existsSync(target) &&
      describeFile(target).hash === file.hash
    )
      continue
    filesystem.mkdirSync(path.dirname(target), { recursive: true })
    const descriptor = filesystem.openSync(target, 'w')
    try {
      visitFile(directory, file, (_file, chunk, bytes) => {
        filesystem.writeSync(descriptor, bytes, 0, bytes.length, chunk.offset)
      })
    } finally {
      filesystem.closeSync(descriptor)
    }
  }
}
