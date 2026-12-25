interface Cursor {
  at: number
  readonly end: number
}

function fail(message: string): never {
  throw new Error('Invalid WASM ABI constant: ' + message)
}

function readByte(data: Buffer, cursor: Cursor): number {
  if (cursor.at >= cursor.end) fail('truncated section')

  return data.readUInt8(cursor.at++)
}

function readUnsigned(data: Buffer, cursor: Cursor): number {
  let result = 0
  let multiplier = 1
  for (let slot = 0; slot < 5; slot++) {
    const value = readByte(data, cursor)
    result += (value & 127) * multiplier
    if (!(value & 128)) {
      if (result > 0xffffffff) fail('integer overflow')

      return result
    }

    multiplier *= 128
  }

  fail('invalid integer')
}

function readSections(data: Buffer): Map<number, Cursor> {
  const sections = new Map<number, Cursor>()
  const cursor: Cursor = { at: 8, end: data.length }
  while (cursor.at < cursor.end) {
    const kind = readByte(data, cursor)
    const length = readUnsigned(data, cursor)
    const end = cursor.at + length
    if (end > cursor.end) fail('section size')

    if (kind) sections.set(kind, { at: cursor.at, end: end })

    cursor.at = end
  }

  return sections
}

function findExport(
  data: Buffer,
  exports: Cursor,
  name: string,
  importedFunctions: number,
): number | undefined {
  let index: number | undefined
  const count = readUnsigned(data, exports)
  for (let slot = 0; slot < count; slot++) {
    const length = readUnsigned(data, exports)
    const end = exports.at + length
    if (end > exports.end) fail('export name')

    const label = data.subarray(exports.at, end).toString('utf8')
    exports.at = end
    const kind = readByte(data, exports)
    const value = readUnsigned(data, exports)
    if (label === name) {
      if (kind !== 0) fail('export is not a function')

      index = value - importedFunctions
    }
  }

  return index
}

function readBody(data: Buffer, code: Cursor): Cursor {
  const size = readUnsigned(data, code)
  const body: Cursor = { at: code.at, end: code.at + size }
  if (body.end > code.end) fail('body size')

  code.at = body.end

  return body
}

function readSigned(data: Buffer, body: Cursor): number {
  let result = 0
  let bits = 0
  let last = 0
  do {
    last = readByte(data, body)
    result |= (last & 127) << bits
    bits += 7
    if (bits > 35) fail('i32 overflow')
  } while (last & 128)

  if (bits < 32 && last & 64) result |= ~0 << bits

  if (data[body.at] === 0x0f) body.at++

  if (readByte(data, body) !== 0x0b || body.at !== body.end) {
    fail('unexpected instructions')
  }

  return result | 0
}

export function exportedI32Constant(
  bytes: Uint8Array,
  name: string,
  importedFunctions = 0,
): number {
  const data = Buffer.from(bytes)
  if (
    data.length < 8 ||
    data.readUInt32LE(0) !== 0x6d736100 ||
    data.readUInt32LE(4) !== 1
  ) {
    fail('header')
  }

  const sections = readSections(data)
  const exports = sections.get(7)
  if (!exports) fail('missing exports')

  const index = findExport(data, exports, name, importedFunctions)
  if (index === undefined || !Number.isInteger(index) || index < 0) {
    fail('missing defined function')
  }

  const code = sections.get(10)
  if (!code) fail('missing code')

  const count = readUnsigned(data, code)
  if (index >= count) fail('function index')

  for (let slot = 0; slot < index; slot++) readBody(data, code)

  const body = readBody(data, code)
  if (readUnsigned(data, body) !== 0 || readByte(data, body) !== 0x41) {
    fail('expected local-free i32.const')
  }

  return readSigned(data, body)
}
