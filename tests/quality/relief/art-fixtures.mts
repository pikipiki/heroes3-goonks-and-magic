import { deflateSync } from 'node:zlib'

const HEADER_LENGTH = 92
const ENTRY_LENGTH = 32
const ENTRY_LIMIT = 4
const GROUP_START = 784
const TABLE_START = 800

export interface DrawnFrame {
  readonly left: number
  readonly top: number
  readonly lines: readonly (readonly number[])[]
}

export interface StoredFile {
  readonly name: string
  readonly bytes: Uint8Array
  readonly isPacked: boolean
}

function frameBytes(frame: DrawnFrame, form: number): Buffer {
  const { left, top: upper, lines } = frame
  const [first = []] = lines
  const header = Buffer.alloc(32 + lines.length * 4)
  const packed = lines.map((line) =>
    Buffer.from([255, line.length - 1, ...line]),
  )
  const numbers = [0, form, 0, 0, first.length, lines.length, left, upper]
  let place = lines.length * 4

  for (const [index, number] of numbers.entries()) {
    header.writeInt32LE(number, index * 4)
  }

  for (const [index, line] of packed.entries()) {
    header.writeUInt32LE(place, 32 + index * 4)
    place += line.length
  }

  const parts = [header, ...packed]

  return Buffer.concat(parts)
}

export function stripBytes(
  size: { readonly width: number; readonly height: number },
  frames: readonly DrawnFrame[],
  form = 1,
): Uint8Array {
  const header = Buffer.alloc(TABLE_START + frames.length * 17)
  const packed = frames.map((frame) => frameBytes(frame, form))
  let place = header.length

  header.writeUInt32LE(size.width, 4)
  header.writeUInt32LE(size.height, 8)
  header.writeUInt32LE(1, 12)
  header.writeUInt32LE(frames.length, GROUP_START + 4)

  for (let index = 0; index < 768; index += 1) {
    header[16 + index] = Math.floor(index / 3)
  }

  for (const [index, frame] of packed.entries()) {
    const start = TABLE_START + frames.length * 13 + index * 4

    header.writeUInt32LE(place, start)
    place += frame.length
  }

  const whole = Buffer.concat([header, ...packed])

  return new Uint8Array(whole)
}

export function archiveBytes(files: readonly StoredFile[]): Uint8Array {
  const header = Buffer.alloc(HEADER_LENGTH + ENTRY_LENGTH * ENTRY_LIMIT)
  const stored = files.map(({ bytes, isPacked }) =>
    isPacked ? deflateSync(bytes) : Buffer.from(bytes),
  )
  let place = header.length

  header.writeUInt32LE(files.length, 8)

  for (const [index, { name, bytes, isPacked }] of files.entries()) {
    const start = HEADER_LENGTH + index * ENTRY_LENGTH
    const length = stored[index]?.length ?? 0

    header.write(name, start, 'latin1')
    header.writeUInt32LE(place, start + 16)
    header.writeUInt32LE(bytes.length, start + 20)
    header.writeUInt32LE(isPacked ? length : 0, start + 28)
    place += length
  }

  const whole = Buffer.concat([header, ...stored])

  return new Uint8Array(whole)
}
