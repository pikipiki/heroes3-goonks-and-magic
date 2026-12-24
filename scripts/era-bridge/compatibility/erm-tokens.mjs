import crypto from 'node:crypto'
export const sha256 = (value) =>
  crypto.createHash('sha256').update(value).digest('hex')
const byteOrderMark = '\u00ef\u00bb\u00bf'
const commandPrefixLength = 2
export function rawHash(value) {
  return sha256(Buffer.from(value, 'latin1'))
}
function readCommand(text, startOffset, startLine) {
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
export function scanTokens(text, file) {
  const tokens = []
  const diagnostics = []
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
