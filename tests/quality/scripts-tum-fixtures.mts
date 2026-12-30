import nodeFs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

import type {
  ImageChain,
  LodEntry,
  SoundEntry,
} from './scripts-tum-fixtures.types.mts'

export function writeJsonFile(filePath: string, value: unknown): void {
  nodeFs.mkdirSync(path.dirname(filePath), { recursive: true })
  nodeFs.writeFileSync(filePath, JSON.stringify(value))
}

export function writeTextFile(filePath: string, text: string): void {
  nodeFs.mkdirSync(path.dirname(filePath), { recursive: true })
  nodeFs.writeFileSync(filePath, text)
}

export function createNoopSharpMock(writtenImages: string[]): () => ImageChain {
  return function sharpMock(): ImageChain {
    const chain: ImageChain = {
      png: () => chain,
      toFile: async (dest) => {
        writtenImages.push(dest)
      },
    }
    return chain
  }
}

export function buildLodArchive(entries: readonly LodEntry[]): Buffer {
  const header = Buffer.alloc(92)
  header.write('LOD\0', 0, 'ascii')
  header.writeUInt32LE(entries.length, 8)
  const table = Buffer.alloc(entries.length * 32)
  let offset = 92 + table.length
  const bodies: Buffer[] = []
  entries.forEach((entry, idx) => {
    const pos = idx * 32
    const rawBytes = Buffer.isBuffer(entry.bytes)
      ? entry.bytes
      : Buffer.from(entry.bytes, 'latin1')
    const stored = entry.compress ? zlib.deflateSync(rawBytes) : rawBytes
    table.write(entry.name, pos, 16, 'ascii')
    table.writeUInt32LE(offset, pos + 16)
    table.writeUInt32LE(entry.reportedSize ?? rawBytes.length, pos + 20)
    table.writeUInt32LE(entry.compress ? stored.length : 0, pos + 28)
    bodies.push(stored)
    offset += stored.length
  })
  return Buffer.concat([header, table, ...bodies])
}

export function buildFrameBlock({
  format = 0,
  fullWidth = 2,
  fullHeight = 1,
  width = 2,
  height = 1,
  left = 0,
  top = 0,
  data = Buffer.from([0, 10]),
} = {}): Buffer {
  const frameHead = Buffer.alloc(32)
  frameHead.writeUInt32LE(format, 4)
  frameHead.writeUInt32LE(fullWidth, 8)
  frameHead.writeUInt32LE(fullHeight, 12)
  frameHead.writeUInt32LE(width, 16)
  frameHead.writeUInt32LE(height, 20)
  frameHead.writeInt32LE(left, 24)
  frameHead.writeInt32LE(top, 28)
  return Buffer.concat([frameHead, data])
}

export function buildIndexedDef(
  totalFrames: number,
  targetIndex: number,
  targetName: string,
  frameOpt?: Parameters<typeof buildFrameBlock>[0],
): Buffer {
  const header = Buffer.alloc(784)
  header.writeUInt32LE(1, 12)
  header[16 + 10 * 3] = 100
  header[16 + 10 * 3 + 1] = 150
  header[16 + 10 * 3 + 2] = 200
  const groupHeader = Buffer.alloc(16 + totalFrames * 17)
  groupHeader.writeUInt32LE(totalFrames, 4)
  const frameOffset = 784 + groupHeader.length
  for (let idx = 0; idx < totalFrames; idx += 1) {
    const label = idx === targetIndex ? targetName : `f${idx}.pcx`
    groupHeader.write(label, 16 + idx * 13, 13, 'latin1')
    groupHeader.writeUInt32LE(frameOffset, 16 + totalFrames * 13 + idx * 4)
  }
  return Buffer.concat([header, groupHeader, buildFrameBlock(frameOpt)])
}

export function buildCrtraits(rowCount: number): string {
  const rows = []
  for (let idx = 0; idx < rowCount; idx += 1) {
    rows.push(
      `Unit${idx}\tUnits${idx}\t0\t0\t0\t0\t0\t0\t500\t100\t100\t2\t0\t100\t10\t12\t12\t10\t20\t0\t2\t1\t5`,
    )
  }
  return rows.join('\n')
}

export function buildCranim(rowCount: number): string {
  const rows = ['Header1', 'Header2']
  const cols = [
    1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ].join('\t')
  for (let idx = 0; idx < rowCount; idx += 1) {
    rows.push(`${cols}\tRef${idx}`)
  }
  return rows.join('\n')
}

export function buildSndArchive(entries: readonly SoundEntry[]): Buffer {
  const header = Buffer.alloc(4)
  header.writeUInt32LE(entries.length, 0)
  const table = Buffer.alloc(entries.length * 48)
  let offset = 4 + table.length
  const bodies: Buffer[] = []
  entries.forEach((entry, idx) => {
    const pos = idx * 48
    table.write(entry.name, pos, 40, 'latin1')
    table.writeUInt32LE(entry.offset ?? offset, pos + 40)
    table.writeUInt32LE(entry.length ?? entry.bytes.length, pos + 44)
    bodies.push(entry.bytes)
    offset += entry.bytes.length
  })
  return Buffer.concat([header, table, ...bodies])
}
