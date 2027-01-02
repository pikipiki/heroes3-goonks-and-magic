import filesystem from 'node:fs'

const SPACE = /\s/u
const BYTE_ORDER_MARK = /^\uFEFF/u

function quotedEnd(text: string, start: number): number {
  let cursor = start + 1
  while (cursor < text.length) {
    const character = text.charAt(cursor)
    if (character === '"') {
      return cursor + 1
    }

    cursor += character === '\\' ? 2 : 1
  }

  return text.length
}

function withoutComments(text: string): string {
  let clean = ''
  let cursor = 0
  while (cursor < text.length) {
    const character = text.charAt(cursor)
    if (character === '"') {
      const boundary = quotedEnd(text, cursor)
      clean += text.slice(cursor, boundary)
      cursor = boundary
    } else if (text.startsWith('//', cursor)) {
      const newline = text.indexOf('\n', cursor + 2)
      clean += '\n'
      cursor = newline < 0 ? text.length : newline + 1
    } else if (text.startsWith('/*', cursor)) {
      cursor += 2
      while (cursor < text.length && !text.startsWith('*/', cursor)) {
        if (text.charAt(cursor) === '\n') {
          clean += '\n'
        }

        cursor++
      }

      cursor += 2
    } else {
      clean += character
      cursor++
    }
  }

  return clean
}

function trailingComma(text: string, start: number): boolean {
  let cursor = start + 1
  while (SPACE.test(text.charAt(cursor))) {
    cursor++
  }

  const next = text.charAt(cursor)

  return next === ']' || next === '}'
}

export function parseJsonc(text: string): unknown {
  const clean = withoutComments(text)
  let output = ''
  let cursor = 0
  while (cursor < clean.length) {
    const character = clean.charAt(cursor)
    if (character === '"') {
      const boundary = quotedEnd(clean, cursor)
      output += clean.slice(cursor, boundary)
      cursor = boundary
      continue
    }

    if (character !== ',' || !trailingComma(clean, cursor)) {
      output += character
    }

    cursor++
  }

  const decoded: unknown = JSON.parse(output.replace(BYTE_ORDER_MARK, ''))

  return decoded
}

export function readJsonc(file: string): unknown {
  return parseJsonc(filesystem.readFileSync(file, 'utf8'))
}
