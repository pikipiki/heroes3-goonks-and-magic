import crypto from 'node:crypto'

export const sha256 = (value: string | Uint8Array): string =>
  crypto.createHash('sha256').update(value).digest('hex')

export interface ErmDiagnostic {
  readonly file: string
  readonly line: number
  readonly code: string
}

export interface ErmToken {
  readonly kind: string
  readonly line: number
  readonly endLine: number
  readonly offset: number
  readonly endOffset: number
  readonly statement: string
  readonly sha256: string
}

interface ScanResult {
  readonly tokens: ErmToken[]
  readonly diagnostics: ErmDiagnostic[]
}

interface CommandResult {
  readonly offset: number
  readonly line: number
  readonly isTerminated: boolean
}

const byteOrderMark = '\u00ef\u00bb\u00bf'
const commandPrefixLength = 2

export function rawHash(value: string): string {
  return sha256(Buffer.from(value, 'latin1'))
}

function readCommand(
  text: string,
  startOffset: number,
  startLine: number,
): CommandResult {
  let offset = startOffset
  let line = startLine
  let quoted = false
  let terminated = false
  offset += commandPrefixLength
  while (offset < text.length) {
    const glyph = text.charAt(offset)
    offset += 1
    if (glyph === '\n') line += 1

    if (glyph === '^') quoted = !quoted

    if (glyph === ';' && !quoted) {
      terminated = true
      break
    }
  }

  return { offset, line, isTerminated: terminated }
}

export function scanTokens(text: string, file: string): ScanResult {
  const tokens: ErmToken[] = []
  const diagnostics: ErmDiagnostic[] = []
  let offset = 0
  let line = 1
  let eligible = true
  if (text.startsWith(byteOrderMark)) offset = byteOrderMark.length

  while (offset < text.length) {
    const glyph = text.charAt(offset)
    if (glyph === '\n') {
      line += 1
      offset += 1
      eligible = true
      continue
    }

    if (eligible && /[\t\r \uFEFF]/.test(glyph)) {
      offset += 1
      continue
    }

    if (!eligible || !/^![!?#$]/.test(text.slice(offset, offset + 2))) {
      eligible = false
      offset += 1
      continue
    }

    const start = offset
    const startLine = line
    const kind = text.charAt(offset + 1)
    const result = readCommand(text, start, startLine)
    offset = result.offset
    line = result.line
    const statement = text.slice(start, offset)
    if (!result.isTerminated) {
      diagnostics.push({ file, line: startLine, code: 'unterminated-command' })
    }

    tokens.push({
      kind,
      line: startLine,
      endLine: line,
      offset: start,
      endOffset: offset,
      statement,
      sha256: rawHash(statement),
    })
    eligible = result.isTerminated
  }

  return { tokens, diagnostics }
}
