import { createHash } from 'node:crypto'
export const cppCommentScope =
  /^work\/vcmi-wasm\/(?:lib|server|test)\/era\/.+\.(?:h|hpp|cpp|cc)$/
const toolingPattern =
  /NOLINT|clang-format (?:off|on)|cppcheck-suppress|IWYU pragma|@license|copyright|SPDX-License-Identifier/i
const literalStart = /(?:^|[^\w])(?:u8|[uUL])?R?$/
function rawDelimiter(source, index) {
  const before = source.slice(Math.max(0, index - 3), index)
  if (!/R$/.test(before) || !literalStart.test(before)) return null
  const open = source.indexOf('(', index + 1)
  return open < 0
    ? null
    : { delimiter: `)${source.slice(index + 1, open)}"`, open }
}
function quotedEnd(source, index, quote) {
  let cursor = index + 1
  while (
    cursor < source.length &&
    source[cursor] !== quote &&
    source[cursor] !== '\n'
  ) {
    cursor += source[cursor] === '\\' ? 2 : 1
  }
  return cursor + 1
}
function isDigitSeparator(source, index) {
  let start = index
  while (start > 0 && /[\w.]/.test(source.charAt(start - 1))) start -= 1
  return start < index && /\d/.test(source.charAt(start))
}
function lineEnd(source, index) {
  let cursor = index
  while (cursor < source.length) {
    if (source[cursor] === '\n' && source[cursor - 1] !== '\\') return cursor
    cursor += 1
  }
  return cursor
}
function skipLiteral(source, index) {
  const char = source[index]
  if (char === '"') {
    const raw = rawDelimiter(source, index)
    if (raw) {
      const close = source.indexOf(raw.delimiter, raw.open)
      return close < 0 ? source.length : close + raw.delimiter.length
    }
    return quotedEnd(source, index, '"')
  }
  if (char === "'" && !isDigitSeparator(source, index))
    return quotedEnd(source, index, "'")
  return null
}
export function scanCppComments(source) {
  const comments = []
  const lineOf = (offset) => source.slice(0, offset).split('\n').length
  let index = 0
  while (index < source.length) {
    const literalEnd = skipLiteral(source, index)
    if (literalEnd !== null) {
      index = literalEnd
      continue
    }
    const pair = source.slice(index, index + 2)
    if (pair === '//' || pair === '/*') {
      const block = pair === '/*'
      const close = block
        ? source.indexOf('*/', index + 2)
        : lineEnd(source, index)
      const blockEnd = close < 0 ? source.length : close + 2
      const end = block ? blockEnd : close
      const value = source.slice(index + 2, block && close >= 0 ? close : end)
      comments.push({
        type: block ? 'block' : 'line',
        value,
        start: index,
        end,
        startLine: lineOf(index),
        endLine: lineOf(end - 1),
      })
      index = end
      continue
    }
    index += 1
  }
  return comments
}
const fingerprint = (comment) =>
  createHash('sha256').update(`${comment.type}\0${comment.value}`).digest('hex')
export function analyzeCppComments(source) {
  const comments = scanCppComments(source)
  const counts = {}
  const lines = new Set()
  const tooling = new Set()
  let masked = source
  for (const comment of comments) {
    const hash = fingerprint(comment)
    counts[hash] = (counts[hash] ?? 0) + 1
    masked =
      masked.slice(0, comment.start) +
      masked.slice(comment.start, comment.end).replace(/[^\n]/g, ' ') +
      masked.slice(comment.end)
    for (let line = comment.startLine; line <= comment.endLine; line += 1) {
      lines.add(line)
      if (toolingPattern.test(comment.value)) tooling.add(line)
    }
  }
  const codeLines = masked.split('\n')
  const fullLines = [...lines].filter((line) => !codeLines[line - 1]?.trim())
  return {
    counts,
    metrics: {
      comments: comments.length,
      commentLines: lines.size,
      fullCommentOnlyLines: fullLines.length,
      toolingLines: fullLines.filter((line) => tooling.has(line)).length,
    },
  }
}
