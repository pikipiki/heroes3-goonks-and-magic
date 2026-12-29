interface PackedChunk {
  offset: number
  size: number
  hash: string
}

interface PackedFile {
  path: string
  size: number
  hash: string
  chunks: PackedChunk[]
}

interface PackingOptions {
  chunkSize?: number
}

interface PackedManifest {
  version: number
  chunkSize: number
  files: PackedFile[]
}

export function packBaseGame(
  source: string,
  destination: string,
  options?: PackingOptions,
): PackedManifest

export function readBaseGame(directory: string): PackedManifest

export function visitBaseGame(
  directory: string,
  consume: (file: PackedFile, chunk: PackedChunk, bytes: Buffer) => void,
): PackedManifest

export function unpackBaseGame(directory: string, destination: string): void
