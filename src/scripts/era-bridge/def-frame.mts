export interface DefFrame {
  readonly width: number
  readonly height: number
  readonly rgba: Buffer
  readonly name: string
}

function fail(message: string): never {
  throw new Error('Invalid DEF: ' + message)
}

function readWord(bytes: Buffer, place: number): number {
  if (!Number.isInteger(place) || place < 0 || place + 4 > bytes.length)
    fail('32-bit read outside file')

  return bytes.readUInt32LE(place)
}

function readHalf(bytes: Buffer, place: number): number {
  if (place < 0 || place + 2 > bytes.length) fail('16-bit read outside file')

  return bytes.readUInt16LE(place)
}

function readByte(bytes: Buffer, place: number): number {
  const value = bytes[place]
  if (value === undefined) fail('byte outside file')

  return value
}

interface FrameEntry {
  readonly name: string
  readonly offset: number
}

function readDirectory(bytes: Buffer): FrameEntry[] {
  let place = 784
  const entries: FrameEntry[] = []
  const groups = readWord(bytes, 12)
  if (groups > 1024) fail('too many groups')

  for (let group = 0; group < groups; group++) {
    const count = readWord(bytes, place + 4)
    if (count > 100000) fail('too many frames')

    place += 16
    if (place + 13 * count > bytes.length) fail('frame names outside file')

    const names: string[] = []
    for (let frame = 0; frame < count; frame++) {
      names.push(
        bytes
          .subarray(place + 13 * frame, place + 13 * (frame + 1))
          .toString('latin1')
          .replace(/\0.*$/, ''),
      )
    }

    place += 13 * count
    for (const [frame, name] of names.entries())
      entries.push({ name, offset: readWord(bytes, place + frame * 4) })

    place += count * 4
  }

  return entries
}

interface FrameHeader {
  readonly format: number
  readonly fullWidth: number
  readonly fullHeight: number
  readonly width: number
  readonly height: number
  readonly left: number
  readonly top: number
  readonly base: number
}

function readHeader(
  bytes: Buffer,
  offset: number,
  legacyPortrait: boolean,
): FrameHeader {
  const format = readWord(bytes, offset + 4)
  const fullWidth = readWord(bytes, offset + 8)
  const fullHeight = readWord(bytes, offset + 12)
  const width = readWord(bytes, offset + 16)
  const height = readWord(bytes, offset + 20)
  const left = readWord(bytes, offset + 24) | 0
  const top = readWord(bytes, offset + 28) | 0
  const base = offset + 32
  if (
    format > 3 ||
    !fullWidth ||
    !fullHeight ||
    fullWidth > 4096 ||
    fullHeight > 4096 ||
    width > 4096 ||
    height > 4096
  )
    fail('invalid dimensions or format')

  if (
    !legacyPortrait &&
    (left < 0 ||
      top < 0 ||
      width + left > fullWidth ||
      height + top > fullHeight)
  )
    fail('frame outside canvas')

  return { format, fullWidth, fullHeight, width, height, left, top, base }
}

function drawPixels(bytes: Buffer, header: FrameHeader, indices: Buffer): void {
  const { format, fullWidth, fullHeight, width, height, left, top, base } =
    header
  let cursor = base

  const put = (column: number, row: number, color: number): void => {
    const xpos = column + left
    const ypos = row + top
    if (xpos >= 0 && ypos >= 0 && xpos < fullWidth && ypos < fullHeight)
      indices[ypos * fullWidth + xpos] = color
  }

  for (let row = 0; row < height; row++) {
    if (format === 1) cursor = base + readWord(bytes, base + row * 4)

    if (format === 2 && row === 0) cursor = base + readHalf(bytes, base)

    let column = 0
    while (column < width) {
      if (format === 3 && column % 32 === 0)
        cursor =
          base +
          readHalf(
            bytes,
            base + 2 * (row * Math.ceil(width / 32) + Math.floor(column / 32)),
          )

      if (format === 0) {
        put(column++, row, readByte(bytes, cursor++))
        continue
      }

      const codeByte = readByte(bytes, cursor++)
      const code = format === 1 ? codeByte : codeByte >> 5
      const count =
        format === 1 ? readByte(bytes, cursor++) + 1 : (codeByte & 31) + 1
      if (
        column + count > width ||
        (format === 3 &&
          Math.floor(column / 32) !== Math.floor((column + count - 1) / 32))
      )
        fail('run exceeds row/chunk')

      for (let step = 0; step < count; step++)
        put(
          column++,
          row,
          code === (format === 1 ? 255 : 7) ? readByte(bytes, cursor++) : code,
        )
    }
  }
}

interface ReservedColor {
  readonly channels: readonly [number, number, number]
  readonly alpha: number
}

const reservedColors: readonly ReservedColor[] = [
  { channels: [0, 255, 255], alpha: 0 },
  { channels: [255, 150, 255], alpha: 64 },
  { channels: [255, 100, 255], alpha: 64 },
  { channels: [255, 50, 255], alpha: 128 },
  { channels: [255, 0, 255], alpha: 128 },
  { channels: [255, 255, 0], alpha: 0 },
  { channels: [180, 0, 255], alpha: 128 },
  { channels: [0, 255, 0], alpha: 64 },
]

function matchesReserved(
  painted: Buffer,
  { channels }: ReservedColor,
): boolean {
  return [...painted].every(
    (value, channel) => Math.abs(value - Number(channels[channel])) < 8,
  )
}

function colorPixels(
  bytes: Buffer,
  { fullWidth, fullHeight }: FrameHeader,
  indices: Buffer,
  legacyPortrait: boolean,
): Buffer {
  const rgba = Buffer.alloc(fullWidth * fullHeight * 4)
  for (const [position, color] of indices.entries()) {
    if (!color) continue

    const painted = bytes.subarray(16 + color * 3, 19 + color * 3)
    const reserved = legacyPortrait ? undefined : reservedColors[color]
    const opacity = position * 4 + 3
    if (reserved && matchesReserved(painted, reserved)) {
      rgba[opacity] = reserved.alpha
      continue
    }

    painted.copy(rgba, position * 4)
    rgba[opacity] =
      legacyPortrait && color < 8 ? Math.round((color / 8) * 255) : 255
  }

  return rgba
}

export function readDefFrame(
  bytes: unknown,
  index: unknown,
  { legacyPortrait = false }: { readonly legacyPortrait?: boolean } = {},
): DefFrame {
  if (
    !Buffer.isBuffer(bytes) ||
    typeof index !== 'number' ||
    !Number.isInteger(index) ||
    index < 0
  )
    fail('expected buffer and frame index')

  const entry = readDirectory(bytes)[index]
  if (entry === undefined) fail('missing frame ' + index)

  const { name, offset } = entry
  const header = readHeader(bytes, offset, legacyPortrait)
  const indices = Buffer.alloc(header.fullWidth * header.fullHeight)
  drawPixels(bytes, header, indices)
  const rgba = colorPixels(bytes, header, indices, legacyPortrait)

  return { width: header.fullWidth, height: header.fullHeight, rgba, name }
}

export function readCreaturePortrait(bytes: unknown, eraId: unknown): DefFrame {
  if (typeof eraId !== 'number' || !Number.isSafeInteger(eraId) || eraId < 0)
    throw new TypeError('Nonnegative ERA creature ID required')

  const image = readDefFrame(bytes, eraId + 2)
  if (
    eraId >= 197 &&
    !new RegExp('^CPr[SL]' + eraId + 'X[.]', 'i').test(image.name)
  )
    throw new Error(
      'Portrait name does not match ERA creature ' + eraId + ': ' + image.name,
    )

  return image
}
